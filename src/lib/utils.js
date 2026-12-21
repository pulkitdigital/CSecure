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

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
