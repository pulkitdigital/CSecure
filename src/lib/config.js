const env = import.meta.env;

/** Firebase is used only when its keys are in .env. Otherwise the site runs in LOCAL mode. */
export const FIREBASE_ON = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

/** Cloudinary is used for image uploads only when configured. Otherwise images are stored inline. */
export const CLOUDINARY_ON = Boolean(
  env.VITE_CLOUDINARY_CLOUD_NAME && env.VITE_CLOUDINARY_UPLOAD_PRESET
);

export const DATA_MODE = FIREBASE_ON ? "firebase" : "local";

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

/**
 * Web3Forms access key: enquiry form emails go to the Gmail this key was made with.
 * This key is meant to sit in website code (it can only send to that one inbox), so it is not a secret.
 * Set VITE_WEB3FORMS_KEY in .env to use a different key.
 */
export const WEB3FORMS_KEY = env.VITE_WEB3FORMS_KEY || "d0847190-3ce1-4c21-9d3d-28d7d60e0237";

export const CONTACT = {
  email: "mkayypvtltd@gmail.com",
  company: "MKAYY Private Limited",
  companyUrl: "https://mkayy.in",
  address: "13 B Meera Patti, T.P. Nagar, G.T.B. Nagar, Prayagraj, Uttar Pradesh 211016",
  cin: "U26400UP2026PTC250928",
  hours: "Mon to Sat, 10:00 AM to 6:00 PM",
};

export const LOGO_URL =
  "https://oceanic-blueviolet-salamander-86.hostingersite.com/wp-content/uploads/2026/12/csecure-logo.webp";
