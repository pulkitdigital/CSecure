// FIREBASE mode storage: Cloud Firestore. Same methods as store/local.js.
// Loaded only when Firebase keys are in .env, so local mode never downloads the SDK.

import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  FieldPath,
  deleteField,
} from "firebase/firestore";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { firebaseConfig } from "../config";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

/*
 * Products are stored inside their category's document:
 *
 *   products/{categorySlug} = {
 *     categoryName: "Induction Cooktops",
 *     categorySlug: "induction-cooktops",
 *     "digital-induction-cooktop": { title, price, specs, ... },   <- one field per product
 *     "push-button-induction-cooktop": { ... },
 *   }
 *
 * Product slugs are lowercase, so they never clash with the camelCase categoryName / categorySlug.
 * A product without a category goes in products/uncategorized.
 * The rest of the app still uses plain "products" + slug: this file maps that to the real place.
 * (A Firestore document holds up to 1 MB, roughly a few hundred products per category.)
 */
const PRODUCTS = "products";
const NO_CATEGORY = "uncategorized";

const folderOf = (data) => data.categorySlug || NO_CATEGORY;
const folderRef = (folder) => doc(db, PRODUCTS, folder);
const isProductField = (value) => value && typeof value === "object" && !Array.isArray(value);

/** Every product: [{ folder, data }]. */
async function allProducts() {
  const snap = await getDocs(collection(db, PRODUCTS));
  const out = [];
  snap.docs.forEach((d) => {
    Object.entries(d.data()).forEach(([slug, value]) => {
      if (isProductField(value)) out.push({ folder: d.id, data: { ...value, id: slug } });
    });
  });
  return out;
}

/** Adds the writes for one product to a batch, and removes it from an old category's document. */
function writeProduct(batch, existing, id, data) {
  const { id: _ignored, ...rest } = data;
  const folder = folderOf(rest);
  const ref = folderRef(folder);
  batch.set(ref, { categorySlug: folder, categoryName: rest.category || "No category" }, { merge: true });
  batch.update(ref, new FieldPath(id), rest);
  existing
    .filter((p) => p.data.id === id && p.folder !== folder)
    .forEach((p) => batch.update(folderRef(p.folder), new FieldPath(id), deleteField()));
}

export const firebaseStore = {
  mode: "firebase",

  async list(col) {
    if (col === PRODUCTS) return (await allProducts()).map((p) => p.data);
    const snap = await getDocs(collection(db, col));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  },

  async get(col, id) {
    if (!id || String(id).includes("/")) return null;
    if (col === PRODUCTS) return (await allProducts()).find((p) => p.data.id === id)?.data || null;
    const snap = await getDoc(doc(db, col, String(id)));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  },

  async set(col, id, data) {
    if (col === PRODUCTS) return this.setMany(col, [{ id, data }]);
    const { id: _ignored, ...rest } = data;
    await setDoc(doc(db, col, id), rest);
  },

  /** Batches of 150 (a product can take 3 writes; Firestore allows 500 per batch). */
  async setMany(col, entries) {
    const existing = col === PRODUCTS ? await allProducts() : [];
    for (let i = 0; i < entries.length; i += 150) {
      const batch = writeBatch(db);
      entries.slice(i, i + 150).forEach(({ id, data }) => {
        if (col === PRODUCTS) writeProduct(batch, existing, id, data);
        else {
          const { id: _ignored, ...rest } = data;
          batch.set(doc(db, col, id), rest);
        }
      });
      await batch.commit();
    }
  },

  async remove(col, id) {
    if (col !== PRODUCTS) return deleteDoc(doc(db, col, id));
    const all = await allProducts();
    const batch = writeBatch(db);
    all
      .filter((p) => p.data.id === id)
      .forEach((p) => {
        const left = all.filter((o) => o.folder === p.folder && o.data.id !== id).length;
        // Last product of that category: drop the empty category document too.
        if (left === 0) batch.delete(folderRef(p.folder));
        else batch.update(folderRef(p.folder), new FieldPath(id), deleteField());
      });
    await batch.commit();
  },
};

/**
 * One-time move for products saved by older layouts:
 *   products/{slug}                     (flat document per product)
 *   products/{categorySlug}/items/{slug} (sub-collection)
 * Runs when the admin signs in; does nothing once every product sits in its category document.
 */
export async function moveOldProducts() {
  const top = await getDocs(collection(db, PRODUCTS));
  const flat = top.docs.filter((d) => typeof d.data().title === "string");
  const items = (await getDocs(collectionGroup(db, "items"))).docs.filter(
    (d) => d.ref.parent.parent?.parent.id === PRODUCTS
  );
  const old = [...flat, ...items];
  if (!old.length) return 0;
  const existing = await allProducts();
  for (let i = 0; i < old.length; i += 120) {
    const batch = writeBatch(db);
    old.slice(i, i + 120).forEach((d) => {
      writeProduct(batch, existing, d.id, d.data());
      batch.delete(d.ref);
    });
    await batch.commit();
  }
  // Old folder documents kept "name"/"slug" fields; the new layout uses categoryName/categorySlug.
  const after = await getDocs(collection(db, PRODUCTS));
  const tidy = writeBatch(db);
  let n = 0;
  after.docs.forEach((d) => {
    const { name, slug } = d.data();
    const drop = {};
    if (typeof name === "string") drop.name = deleteField(); // a product called "name" would be a map, so it stays
    if (typeof slug === "string") drop.slug = deleteField();
    if (Object.keys(drop).length) {
      tidy.update(d.ref, drop);
      n++;
    }
  });
  if (n) await tidy.commit();
  return old.length;
}

/* Admin login: real Firebase Authentication (email + password user). */
export const firebaseAuth = {
  watch(callback) {
    return onAuthStateChanged(auth, (user) => {
      callback(Boolean(user));
      if (user) {
        moveOldProducts()
          .then((n) => n && console.info(`Moved ${n} products into their category documents.`))
          .catch((err) => console.error("Moving products into their category documents failed:", err));
      }
    });
  },
  login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  },
  logout() {
    return signOut(auth);
  },
};
