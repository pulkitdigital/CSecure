/** "Room Heaters & More" -> "room-heaters-and-more". Used for product/category slugs (= document ids). */
export function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Sort by numeric `order` (missing -> last), then by a text field. */
export function byOrderThen(textKey) {
  return (a, b) => {
    const ao = Number.isFinite(a.order) ? a.order : 9999;
    const bo = Number.isFinite(b.order) ? b.order : 9999;
    if (ao !== bo) return ao - bo;
    return String(a[textKey] ?? "").localeCompare(String(b[textKey] ?? ""));
  };
}

export function toNumberOrNull(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** 1499 -> "₹1,499". Returns "" for empty values so callers can just skip it. */
export function formatPrice(value) {
  return Number.isFinite(value) ? inr.format(value) : "";
}

/** Whole-number % off, only when MRP is really higher than the price. */
export function discountPercent(price, mrp) {
  if (!Number.isFinite(price) || !Number.isFinite(mrp) || mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function uniqueStrings(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((x) => String(x ?? "").trim()).filter(Boolean))];
}

/** Parts of a date in India time: { year, month, day, hour, minute, second } as 2-digit strings. */
function indiaParts(date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

/**
 * Enquiry id that sorts by date in the Firebase console, in India time:
 * "2026-12-21_23-28-17_aditya-kumar_k3p". The 3 letters at the end keep two
 * enquiries from the same name in the same second apart.
 */
export function enquiryId(name, date = new Date()) {
  const t = indiaParts(date);
  const who = slugify(name).slice(0, 30) || "visitor";
  const tail = Math.random().toString(36).slice(2, 5).padEnd(3, "0");
  return `${t.year}-${t.month}-${t.day}_${t.hour}-${t.minute}-${t.second}_${who}_${tail}`;
}

/** "21 Dec 2026, 11:28:17 PM IST" */
export function indiaDateTime(date = new Date()) {
  const s = date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
  });
  return `${s.replace(/\b(am|pm)\b/, (m) => m.toUpperCase())} IST`;
}
