// All data access for the site and admin. Works the same in local and Firebase mode.
// Products and categories use their slug as the document id (like TensoCraft).

import { getStore } from "./store";
import { DATA_MODE } from "./config";
import {
  byOrderThen,
  enquiryId,
  indiaDateTime,
  slugify,
  SLUG_RE,
  toNumberOrNull,
  uniqueStrings,
} from "./utils";

const now = () => new Date().toISOString();

function assertSlug(value, label) {
  const s = String(value ?? "").trim();
  if (!s || !SLUG_RE.test(s)) {
    throw new Error(`Invalid ${label} "${value}". Use lowercase letters, numbers and hyphens only.`);
  }
  return s;
}

const str = (v) => String(v ?? "").trim();

/* ------------------------------------------------------------------ */
/* Seed (LOCAL mode only): fill an empty browser DB with the catalogue */
/* ------------------------------------------------------------------ */

let seedPromise = null;
// Bump when src/data/seed.json changes so existing local browsers pick up the new catalogue.
const SEED_VERSION = 8;

function ensureSeeded() {
  if (DATA_MODE !== "local") return Promise.resolve();
  if (!seedPromise) {
    seedPromise = (async () => {
      const store = await getStore();
      const flag = await store.get("meta", "seed");
      if (flag && (flag.version || 1) >= SEED_VERSION) return;
      const seed = (await import("../data/seed.json")).default;
      // First run: create. Older seed: refresh catalogue rows (matched by slug).
      const data = normalizeImport(seed).data;
      if (flag) {
        // Drop rows the old seed created that the new catalogue renamed. Anything
        // added in the admin after seeding (createdAt later than flag.at) is kept.
        const keep = new Set(data.products.map((p) => p.slug));
        const stale = (await store.list("products")).filter((p) => !keep.has(p.id) && p.createdAt && p.createdAt <= flag.at);
        for (const p of stale) await store.remove("products", p.id);
      }
      await runImport(data, flag ? "upsert" : "create", { skipSeedCheck: true });
      if (flag) {
        // Same for categories the new catalogue dropped, unless a product still uses them.
        const keep = new Set(data.categories.map((c) => c.slug));
        (await store.list("products")).forEach((p) => keep.add(p.categorySlug));
        const stale = (await store.list("categories")).filter((c) => !keep.has(c.id) && c.createdAt && c.createdAt <= flag.at);
        for (const c of stale) await store.remove("categories", c.id);
      }
      await store.set("meta", "seed", { at: now(), version: SEED_VERSION });
    })();
  }
  return seedPromise;
}

async function store() {
  await ensureSeeded();
  return getStore();
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

function normalizeColours(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((c) => ({ name: str(c?.name), hex: str(c?.hex) || "#cccccc" }))
    .filter((c) => c.name);
}

function normalizeHighlights(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((h) => (typeof h === "string" ? { title: str(h), text: "" } : { title: str(h?.title), text: str(h?.text) }))
    .filter((h) => h.title);
}

function normalizeSpecs(specs) {
  if (!specs) return [];
  const rows = Array.isArray(specs)
    ? specs
    : Object.entries(specs).map(([key, value]) => ({ key, value }));
  return rows
    .map((r) => ({ key: str(r?.key), value: str(r?.value) }))
    .filter((r) => r.key && r.value);
}

/** Cleans product fields coming from the form or an import file. */
function cleanProduct(data) {
  return {
    title: str(data.title),
    slug: str(data.slug),
    sku: str(data.sku),
    categorySlug: str(data.categorySlug),
    shortDescription: str(data.shortDescription),
    fullDescription: str(data.fullDescription),
    imageUrl: str(data.imageUrl),
    galleryUrls: Array.isArray(data.galleryUrls) ? data.galleryUrls.filter(Boolean) : [],
    price: toNumberOrNull(data.price),
    mrp: toNumberOrNull(data.mrp),
    warranty: str(data.warranty),
    colours: normalizeColours(data.colours),
    features: uniqueStrings(data.features),
    highlights: normalizeHighlights(data.highlights),
    specs: normalizeSpecs(data.specs),
    featured: Boolean(data.featured),
    published: data.published !== false,
    order: Number.isFinite(Number(data.order)) ? Number(data.order) : 0,
  };
}

/** Returns the display name for a category slug, creating the category if it's new. */
async function resolveCategory(s, categorySlug, typedName) {
  const slug = slugify(categorySlug || typedName);
  if (!slug) return { categorySlug: "", category: "" };
  const existing = await s.get("categories", slug);
  if (existing) return { categorySlug: slug, category: existing.name };
  const name = str(typedName) || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  await createCategory({ name, slug });
  return { categorySlug: slug, category: name };
}

export async function getProducts({ publishedOnly = false } = {}) {
  const s = await store();
  let items = await s.list("products");
  if (publishedOnly) items = items.filter((p) => p.published !== false);
  return items.sort(byOrderThen("title"));
}

export async function getProduct(slug) {
  const s = await store();
  return s.get("products", slug);
}

export async function getPublishedProduct(slug) {
  const p = await getProduct(slug);
  return p && p.published !== false ? p : null;
}

/**
 * Create a product. `newCategoryName` lets the form's "+ Add new category" option
 * create a category on the fly.
 */
export async function createProduct(data, { newCategoryName = "" } = {}) {
  const s = await store();
  const fields = cleanProduct(data);
  if (!fields.title) throw new Error("Product name is required.");
  const slug = assertSlug(fields.slug || slugify(fields.title), "product slug");
  if (await s.get("products", slug)) {
    throw new Error(`A product with slug "${slug}" already exists.`);
  }
  const cat = await resolveCategory(s, fields.categorySlug, newCategoryName);
  await s.set("products", slug, { ...fields, ...cat, slug, createdAt: now(), updatedAt: now() });
  return slug;
}

/** Update a product. If the slug changes, the document moves to the new id. */
export async function updateProduct(id, data, { newCategoryName = "" } = {}) {
  const s = await store();
  const current = await s.get("products", id);
  if (!current) throw new Error("Product not found.");
  const fields = cleanProduct({ ...current, ...data });
  const slug = assertSlug(fields.slug || id, "product slug");
  if (slug !== id && (await s.get("products", slug))) {
    throw new Error(`A product with slug "${slug}" already exists.`);
  }
  const cat = await resolveCategory(s, fields.categorySlug, newCategoryName);
  const { id: _id, ...rest } = current;
  await s.set("products", slug, { ...rest, ...fields, ...cat, slug, updatedAt: now() });
  if (slug !== id) await s.remove("products", id);
  return slug;
}

/** Quick change of a few fields (publish toggle, featured toggle) without the full form. */
export async function patchProduct(id, patch) {
  const s = await store();
  const current = await s.get("products", id);
  if (!current) throw new Error("Product not found.");
  const { id: _id, ...rest } = current;
  await s.set("products", id, { ...rest, ...patch, updatedAt: now() });
}

export async function deleteProduct(id) {
  const s = await store();
  await s.remove("products", id);
}

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export async function getCategories() {
  const s = await store();
  return (await s.list("categories")).sort(byOrderThen("name"));
}

export async function getCategory(slug) {
  const s = await store();
  return s.get("categories", slug);
}

/** { [categorySlug]: number of products } — counts all products, or published only. */
export async function getCategoryCounts({ publishedOnly = false } = {}) {
  const products = await getProducts({ publishedOnly });
  return products.reduce((acc, p) => {
    if (p.categorySlug) acc[p.categorySlug] = (acc[p.categorySlug] || 0) + 1;
    return acc;
  }, {});
}

export async function createCategory(data) {
  const s = await getStore(); // no ensureSeeded here: the seeder itself calls this
  const name = str(data?.name);
  if (!name) throw new Error("Category name is required.");
  const slug = assertSlug(data.slug || slugify(name), "category slug");
  if (await s.get("categories", slug)) {
    throw new Error(`A category with slug "${slug}" already exists.`);
  }
  let order = Number(data.order);
  if (!Number.isFinite(order) || data.order === "" || data.order === undefined) {
    const all = await s.list("categories");
    order = all.reduce((max, c) => Math.max(max, Number(c.order) || 0), 0) + 1;
  }
  await s.set("categories", slug, {
    name,
    slug,
    description: str(data.description),
    coverImage: str(data.coverImage),
    order,
    showOnHome: data.showOnHome !== false,
    createdAt: now(),
    updatedAt: now(),
  });
  return slug;
}

/** Slug is locked after creation. Renaming also updates the name stored on its products. */
export async function updateCategory(slug, data) {
  const s = await store();
  const current = await s.get("categories", slug);
  if (!current) throw new Error("Category not found.");
  const name = str(data.name ?? current.name);
  if (!name) throw new Error("Category name is required.");
  const { id: _id, ...rest } = current;
  await s.set("categories", slug, {
    ...rest,
    name,
    description: str(data.description ?? current.description),
    coverImage: str(data.coverImage ?? current.coverImage),
    order: Number.isFinite(Number(data.order)) ? Number(data.order) : current.order,
    showOnHome: data.showOnHome ?? current.showOnHome,
    updatedAt: now(),
  });

  if (name !== current.name) {
    const products = (await s.list("products")).filter((p) => p.categorySlug === slug);
    await s.setMany(
      "products",
      products.map(({ id, ...p }) => ({ id, data: { ...p, category: name, updatedAt: now() } }))
    );
  }
}

/** Blocked while products still use the category. */
export async function deleteCategory(slug) {
  const s = await store();
  const count = (await s.list("products")).filter((p) => p.categorySlug === slug).length;
  if (count > 0) {
    throw new Error(
      `This category still has ${count} product${count === 1 ? "" : "s"}. Move or delete them first.`
    );
  }
  await s.remove("categories", slug);
}

/* ------------------------------------------------------------------ */
/* Enquiries (contact form)                                            */
/* ------------------------------------------------------------------ */

export async function addEnquiry(data) {
  const s = await getStore();
  const at = new Date();
  const id = enquiryId(data.name, at); // e.g. 2026-12-21_23-28-17_aditya-kumar_k3p
  await s.set("enquiries", id, {
    name: str(data.name).slice(0, 200), // limits match firestore.rules
    contact: str(data.contact),
    brand: str(data.brand),
    lookingFor: str(data.lookingFor),
    type: str(data.type),
    product: str(data.product),
    message: str(data.message).slice(0, 5000),
    status: "new",
    receivedOn: indiaDateTime(at), // readable in the Firebase console
    createdAt: at.toISOString(),
  });
  return id;
}

export async function getEnquiries() {
  const s = await getStore();
  const items = await s.list("enquiries");
  return items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function setEnquiryStatus(id, status) {
  const s = await getStore();
  const current = await s.get("enquiries", id);
  if (!current) throw new Error("Enquiry not found.");
  const { id: _id, ...rest } = current;
  await s.set("enquiries", id, { ...rest, status });
}

export async function deleteEnquiry(id) {
  const s = await getStore();
  await s.remove("enquiries", id);
}

/* ------------------------------------------------------------------ */
/* Bulk import / export (JSON)                                         */
/* ------------------------------------------------------------------ */

/**
 * Checks an import file `{ categories: [...], products: [...] }` and returns
 * `{ data, errors }`. Product `category` may be a category name or slug.
 */
export function normalizeImport(raw) {
  const errors = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { data: { categories: [], products: [] }, errors: ["File must be a JSON object with categories and products."] };
  }

  const categories = [];
  const catSlugs = new Set();
  (Array.isArray(raw.categories) ? raw.categories : []).forEach((c, i) => {
    const name = str(c?.name);
    const slug = slugify(c?.slug || name);
    if (!name || !slug) return errors.push(`Category #${i + 1}: name is missing.`);
    if (catSlugs.has(slug)) return errors.push(`Category "${name}": duplicate slug "${slug}".`);
    catSlugs.add(slug);
    categories.push({
      name,
      slug,
      description: str(c.description),
      coverImage: str(c.coverImage),
      order: Number.isFinite(Number(c.order)) ? Number(c.order) : i + 1,
      showOnHome: c.showOnHome !== false,
    });
  });

  const products = [];
  const prodSlugs = new Set();
  (Array.isArray(raw.products) ? raw.products : []).forEach((p, i) => {
    const title = str(p?.title);
    const slug = slugify(p?.slug || title);
    if (!title || !slug) return errors.push(`Product #${i + 1}: title is missing.`);
    if (prodSlugs.has(slug)) return errors.push(`Product "${title}": duplicate slug "${slug}".`);
    prodSlugs.add(slug);
    const catText = str(p.category || p.categorySlug);
    products.push({
      ...cleanProduct({ ...p, slug, order: p.order ?? i + 1 }),
      categorySlug: slugify(catText),
      categoryName: catText,
    });
  });

  if (categories.length === 0 && products.length === 0 && errors.length === 0) {
    errors.push("No categories or products found in this file.");
  }
  return { data: { categories, products }, errors };
}

/**
 * Writes normalized import data. mode "create" skips rows that already exist;
 * "upsert" overwrites them (matched by slug). Categories referenced by products
 * but missing from the file are created automatically.
 */
export async function runImport({ categories, products }, mode = "create", { skipSeedCheck = false } = {}) {
  const s = skipSeedCheck ? await getStore() : await store();
  const result = {
    categories: { created: 0, updated: 0, skipped: 0 },
    products: { created: 0, updated: 0, skipped: 0 },
  };

  const existingCats = new Map((await s.list("categories")).map((c) => [c.id, c]));
  const catWrites = [];
  const ts = now();

  const putCategory = (cat) => {
    const old = existingCats.get(cat.slug);
    if (old && mode !== "upsert") return void result.categories.skipped++;
    catWrites.push({
      id: cat.slug,
      data: { createdAt: old?.createdAt || ts, ...cat, updatedAt: ts },
    });
    result.categories[old ? "updated" : "created"]++;
    existingCats.set(cat.slug, { ...cat, id: cat.slug });
  };

  categories.forEach(putCategory);

  // Categories used by products but not defined anywhere yet.
  let nextOrder = Math.max(0, ...[...existingCats.values()].map((c) => Number(c.order) || 0)) + 1;
  products.forEach((p) => {
    if (p.categorySlug && !existingCats.has(p.categorySlug)) {
      putCategory({
        name: p.categoryName || p.categorySlug,
        slug: p.categorySlug,
        description: "",
        coverImage: "",
        order: nextOrder++,
        showOnHome: true,
      });
    }
  });
  if (catWrites.length) await s.setMany("categories", catWrites);

  const existingProducts = new Map((await s.list("products")).map((p) => [p.id, p]));
  const prodWrites = [];
  products.forEach(({ categoryName: _n, ...p }) => {
    const old = existingProducts.get(p.slug);
    if (old && mode !== "upsert") return void result.products.skipped++;
    const category = p.categorySlug ? existingCats.get(p.categorySlug)?.name || "" : "";
    const { id: _id, ...oldRest } = old || {};
    // An import without images never wipes images already added in the admin.
    const imageUrl = p.imageUrl || oldRest.imageUrl || "";
    prodWrites.push({
      id: p.slug,
      data: {
        ...oldRest,
        ...p,
        imageUrl,
        galleryUrls: p.galleryUrls.length ? p.galleryUrls : oldRest.galleryUrls || [],
        // A product can't be public without a main image: it stays a draft until one is added.
        published: p.published && Boolean(imageUrl),
        category,
        createdAt: oldRest.createdAt || ts,
        updatedAt: ts,
      },
    });
    result.products[old ? "updated" : "created"]++;
  });
  if (prodWrites.length) await s.setMany("products", prodWrites);

  return result;
}

/** Full backup in the same shape the importer reads. */
export async function exportBackup() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const strip = ({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest;
  return {
    exportedAt: now(),
    categories: categories.map(strip),
    products: products.map(({ category, categorySlug, ...p }) => ({
      ...strip(p),
      category: categorySlug || category || "",
    })),
  };
}

/** Load the built-in CSecure catalogue (same data the local site starts with). */
export async function importSampleCatalogue(mode = "create") {
  const seed = (await import("../data/seed.json")).default;
  return runImport(normalizeImport(seed).data, mode);
}
