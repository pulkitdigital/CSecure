import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FIREBASE_ON } from "../lib/config";

// LOCAL mode: email/password from .env, checked in the browser (like TensoCraft).
// FIREBASE mode: real Firebase Authentication, so Firestore rules can protect writes.

const STORAGE_KEY = "csecure-admin";
const AuthContext = createContext(null);

function readFlag() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const firebaseAuth = () => import("../lib/store/firebase").then((m) => m.firebaseAuth);

export function AuthProvider({ children }) {
  const [isAdmin, setIsAdmin] = useState(FIREBASE_ON ? false : readFlag);
  const [ready, setReady] = useState(!FIREBASE_ON);

  useEffect(() => {
    if (!FIREBASE_ON) return undefined;
    let unsub = () => {};
    firebaseAuth().then((auth) => {
      unsub = auth.watch((signedIn) => {
        setIsAdmin(signedIn);
        setReady(true);
      });
    });
    return () => unsub();
  }, []);

  const login = useCallback(async (email, password) => {
    if (FIREBASE_ON) {
      try {
        await (await firebaseAuth()).login(email.trim(), password);
        return { ok: true };
      } catch {
        return { ok: false, error: "Invalid email or password." };
      }
    }

    // Written as "Firebase key ? empty : value" on purpose: with Firebase keys in .env the build
    // folds this to "", so the local-mode password never ends up in the public JavaScript.
    const adminEmail = (import.meta.env.VITE_FIREBASE_API_KEY ? "" : import.meta.env.VITE_ADMIN_EMAIL ?? "").trim();
    const adminPassword = import.meta.env.VITE_FIREBASE_API_KEY ? "" : import.meta.env.VITE_ADMIN_PASSWORD ?? "";
    if (!adminEmail || !adminPassword) {
      return {
        ok: false,
        error: "Admin login is not configured. Set VITE_ADMIN_EMAIL and VITE_ADMIN_PASSWORD in .env and restart the dev server.",
      };
    }
    if (email.trim().toLowerCase() === adminEmail.toLowerCase() && password === adminPassword) {
      try {
        sessionStorage.setItem(STORAGE_KEY, "true");
      } catch {
        /* sessionStorage blocked: state still works for this tab */
      }
      setIsAdmin(true);
      return { ok: true };
    }
    return { ok: false, error: "Invalid email or password." };
  }, []);

  const logout = useCallback(async () => {
    if (FIREBASE_ON) await (await firebaseAuth()).logout();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setIsAdmin(false);
  }, []);

  const value = useMemo(() => ({ isAdmin, ready, login, logout }), [isAdmin, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
