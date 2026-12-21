// LOCAL mode storage: IndexedDB in this browser. Same 5 methods as store/firebase.js.
// Nothing leaves the computer. Clearing site data in the browser wipes it.

const DB_NAME = "csecure";
const DB_VERSION = 1;
const COLLECTIONS = ["products", "categories", "enquiries", "meta"];

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      COLLECTIONS.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run(col, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(col, mode);
        const store = tx.objectStore(col);
        let result;
        Promise.resolve(fn(store, (r) => (result = r))).catch(reject);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

export const localStore = {
  mode: "local",

  /** All docs in a collection as [{ id, ...data }]. */
  list(col) {
    return run(col, "readonly", (store, done) => {
      const items = [];
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          items.push({ ...cursor.value, id: cursor.key });
          cursor.continue();
        } else done(items);
      };
    });
  },

  /** One doc or null. */
  get(col, id) {
    return run(col, "readonly", (store, done) => {
      const req = store.get(id);
      req.onsuccess = () => done(req.result ? { ...req.result, id } : null);
    });
  },

  /** Create or fully replace a doc. */
  set(col, id, data) {
    const { id: _ignored, ...rest } = data;
    return run(col, "readwrite", (store) => {
      store.put(rest, id);
    });
  },

  /** Write many docs at once: [{ id, data }]. */
  setMany(col, entries) {
    return run(col, "readwrite", (store) => {
      entries.forEach(({ id, data }) => {
        const { id: _ignored, ...rest } = data;
        store.put(rest, id);
      });
    });
  },

  remove(col, id) {
    return run(col, "readwrite", (store) => {
      store.delete(id);
    });
  },
};
