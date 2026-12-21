// Image uploads for the admin.
// Cloudinary configured -> unsigned upload into CSecure/<category>/<product>, returns the URL.
// Not configured (local mode) -> image is resized in the browser and stored as a data URL.

import { CLOUDINARY_ON } from "./config";
import { slugify } from "./utils";

export const MAX_FILE_MB = 10;
const ROOT_FOLDER = "CSecure";

export function validateImageFile(file) {
  if (!file.type.startsWith("image/")) return `${file.name} is not an image.`;
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `${file.name} is larger than ${MAX_FILE_MB} MB.`;
  return "";
}

// Cloudinary treats a segment like "v123" as a version number, so prefix it.
const segment = (text, fallback) => {
  const s = slugify(text) || fallback;
  return /^v\d/.test(s) ? `p-${s}` : s;
};

export function productFolder(categorySlug, productSlug) {
  return `${ROOT_FOLDER}/${segment(categorySlug, "uncategorized")}/${segment(productSlug, "untitled")}`;
}

export const CATEGORY_FOLDER = `${ROOT_FOLDER}/_categories`;

async function uploadToCloudinary(file, folder) {
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
  body.append("folder", folder);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message || `Upload failed (HTTP ${res.status}).`);
  }
  return data.secure_url;
}

function resizeToDataUrl(file, maxSize = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/webp", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read ${file.name}.`));
    };
    img.src = url;
  });
}

export function uploadImage(file, folder) {
  return CLOUDINARY_ON ? uploadToCloudinary(file, folder) : resizeToDataUrl(file);
}

/** Adds automatic format/quality to Cloudinary URLs; other URLs are returned unchanged. */
export function optimizedUrl(url) {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", "/upload/f_auto,q_auto/");
}
