import { FIREBASE_ON } from "../config";

let storePromise = null;

/** The active storage adapter (Firebase if configured, otherwise local IndexedDB). */
export function getStore() {
  if (!storePromise) {
    storePromise = FIREBASE_ON
      ? import("./firebase").then((m) => m.firebaseStore)
      : import("./local").then((m) => m.localStore);
  }
  return storePromise;
}
