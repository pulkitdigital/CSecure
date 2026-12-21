// Moves every catalogue image in src/data/seed.json to Cloudinary and rewrites seed.json with the new URLs.
//
//   node scripts/upload-images-to-cloudinary.mjs
//
// Folders (same as the admin uses for new uploads, see src/lib/upload.js):
//   CSecure/<category-slug>/<product-slug>/main          product main image
//   CSecure/<category-slug>/<product-slug>/gallery-1..n  product gallery images
//   CSecure/_categories/<category-slug>                  category cover image
//
// Uses the UNSIGNED upload preset from .env, so no Cloudinary secret is needed.
// Images already on Cloudinary are skipped, so it is safe to run again.
// The seed.json from before the first run is kept in scripts/seed.before-cloudinary.json.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import { slugify } from "../src/lib/utils.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const seedPath = join(root, "src/data/seed.json");
const backupPath = join(root, "scripts/seed.before-cloudinary.json");

function readEnv() {
  const env = {};
  for (const line of readFileSync(join(root, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
}

const env = readEnv();
const cloud = env.VITE_CLOUDINARY_CLOUD_NAME;
const preset = env.VITE_CLOUDINARY_UPLOAD_PRESET;
if (!cloud || !preset) {
  console.error("Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env first.");
  process.exit(1);
}

// Same rule as src/lib/upload.js: Cloudinary reads "v123" as a version number.
const segment = (text, fallback) => {
  const s = slugify(text) || fallback;
  return /^v\d/.test(s) ? `p-${s}` : s;
};

const isCloudinary = (url) => String(url).includes("res.cloudinary.com");

async function loadImage(url) {
  if (url.startsWith("/")) {
    const file = join(root, "public", url);
    if (!existsSync(file)) throw new Error(`missing file public${url}`);
    return new Blob([readFileSync(file)]);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed (HTTP ${res.status})`);
  return await res.blob();
}

async function upload(url, folder, publicId) {
  const body = new FormData();
  body.append("file", await loadImage(url), basename(url.split("?")[0]));
  body.append("upload_preset", preset);
  body.append("folder", folder);
  body.append("public_id", publicId);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) throw new Error(data?.error?.message || `upload failed (HTTP ${res.status})`);
  return data.secure_url;
}

const seed = JSON.parse(readFileSync(seedPath, "utf8"));
if (!existsSync(backupPath)) writeFileSync(backupPath, JSON.stringify(seed, null, 2) + "\n");

let done = 0, skipped = 0;
const failed = [];

async function move(url, folder, publicId, label) {
  if (!url) return url;
  if (isCloudinary(url)) { skipped++; return url; }
  try {
    const out = await upload(url, folder, publicId);
    done++;
    console.log(`ok   ${label} -> ${folder}/${publicId}`);
    return out;
  } catch (err) {
    failed.push(`${label}: ${err.message}`);
    console.log(`FAIL ${label}: ${err.message}`);
    return url; // keep the old link so the site still shows something
  }
}

for (const c of seed.categories) {
  const slug = slugify(c.slug || c.name);
  c.coverImage = await move(c.coverImage, "CSecure/_categories", segment(slug, "category"), `category "${c.name}"`);
}

for (const p of seed.products) {
  const folder = `CSecure/${segment(p.category || p.categorySlug, "uncategorized")}/${segment(p.slug || p.title, "untitled")}`;
  p.imageUrl = await move(p.imageUrl, folder, "main", `product "${p.title}"`);
  const gallery = [];
  for (const [i, g] of (p.galleryUrls || []).entries()) {
    gallery.push(await move(g, folder, `gallery-${i + 1}`, `product "${p.title}" gallery ${i + 1}`));
  }
  if (p.galleryUrls) p.galleryUrls = gallery;
}

writeFileSync(seedPath, JSON.stringify(seed, null, 2) + "\n");
console.log(`\nUploaded ${done}, already on Cloudinary ${skipped}, failed ${failed.length}.`);
if (failed.length) {
  console.log(failed.join("\n"));
  process.exit(1);
}
