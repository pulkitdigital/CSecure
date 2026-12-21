// CSV import / export for products (opens in Excel or Google Sheets).
// One row = one product. List columns hold several values separated by " | ".

export const CSV_COLUMNS = [
  "title",
  "slug",
  "sku",
  "category",
  "price",
  "mrp",
  "warranty",
  "shortDescription",
  "fullDescription",
  "imageUrl",
  "galleryUrls",
  "features",
  "highlights",
  "specs",
  "colours",
  "featured",
  "published",
  "order",
];

/** What each column expects, shown on the import page. */
export const CSV_HELP = [
  ["title", "Product name. Required."],
  ["slug", "Web address part. Leave empty to make it from the title."],
  ["category", "Category name or slug, e.g. Induction Cooktops. A new name creates the category."],
  ["price / mrp", "Numbers only, e.g. 1499. Leave empty to hide the price."],
  ["imageUrl", "Link to the main image. Without it the product is saved as a draft."],
  ["galleryUrls", "More image links: link1 | link2"],
  ["features", "Feature 1 | Feature 2"],
  ["highlights", "Title: text | Title: text"],
  ["specs", "Power: 2000W | Voltage: 220-240V"],
  ["colours", "Black #111111 | Red #c62a2a (colour code optional)"],
  ["featured / published", "yes or no"],
  ["order", "Number for sorting, lower comes first."],
];

const SEP = "|";
const splitList = (v) => String(v ?? "").split(SEP).map((s) => s.trim()).filter(Boolean);

/** "Title: text" -> ["Title", "text"]; splits at the first colon only. */
function splitPair(item) {
  const i = item.indexOf(":");
  return i === -1 ? [item.trim(), ""] : [item.slice(0, i).trim(), item.slice(i + 1).trim()];
}

function toBool(v, fallback) {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return fallback;
  return ["yes", "y", "true", "1", "haan", "ha"].includes(s);
}

/** Parses CSV text (commas or semicolons, quoted fields, line breaks inside quotes). */
export function parseCsv(text) {
  const src = String(text).replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] || "";
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

/**
 * CSV text -> the same `{ categories, products }` shape the JSON importer reads.
 * Throws if the file has no "title" column.
 */
export function csvToImport(text) {
  const rows = parseCsv(text);
  if (!rows.length) throw new Error("The CSV file is empty.");
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[\s_-]+/g, ""));
  const col = (name) => header.indexOf(name.toLowerCase());
  if (col("title") === -1) throw new Error('The first row must have the column names, including "title". Download the sample CSV to see them.');

  const products = rows.slice(1).map((r) => {
    const get = (name) => {
      const i = col(name);
      return i === -1 ? "" : String(r[i] ?? "").trim();
    };
    return {
      title: get("title"),
      slug: get("slug"),
      sku: get("sku"),
      category: get("category"),
      price: get("price").replace(/[₹,\s]/g, ""),
      mrp: get("mrp").replace(/[₹,\s]/g, ""),
      warranty: get("warranty"),
      shortDescription: get("shortDescription"),
      fullDescription: get("fullDescription"),
      imageUrl: get("imageUrl"),
      galleryUrls: splitList(get("galleryUrls")),
      features: splitList(get("features")),
      highlights: splitList(get("highlights")).map((h) => {
        const [title, text] = splitPair(h);
        return { title, text };
      }),
      specs: splitList(get("specs")).map((s) => {
        const [key, value] = splitPair(s);
        return { key, value };
      }),
      colours: splitList(get("colours")).map((c) => {
        const hex = c.match(/#[0-9a-f]{3,8}\b/i)?.[0] || "";
        return { name: c.replace(hex, "").trim(), hex };
      }),
      featured: toBool(get("featured"), false),
      published: toBool(get("published"), true),
      ...(get("order") !== "" ? { order: get("order") } : {}),
    };
  });
  return { categories: [], products };
}

const cell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Products (as stored) -> CSV text with a BOM so Excel reads ₹ and other characters correctly. */
export function productsToCsv(products) {
  const lines = [CSV_COLUMNS.join(",")];
  products.forEach((p) => {
    const values = {
      ...p,
      category: p.category || p.categorySlug || "",
      price: p.price ?? "",
      mrp: p.mrp ?? "",
      galleryUrls: (p.galleryUrls || []).join(` ${SEP} `),
      features: (p.features || []).join(` ${SEP} `),
      highlights: (p.highlights || []).map((h) => (h.text ? `${h.title}: ${h.text}` : h.title)).join(` ${SEP} `),
      specs: (p.specs || []).map((s) => `${s.key}: ${s.value}`).join(` ${SEP} `),
      colours: (p.colours || []).map((c) => `${c.name} ${c.hex || ""}`.trim()).join(` ${SEP} `),
      featured: p.featured ? "yes" : "no",
      published: p.published === false ? "no" : "yes",
    };
    lines.push(CSV_COLUMNS.map((c) => cell(values[c])).join(","));
  });
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

/** Two filled example rows to copy. */
export const SAMPLE_PRODUCTS = [
  {
    title: "Quartz Room Heater 400W/800W",
    sku: "CS-RH-001",
    category: "Room Heaters",
    price: 1499,
    mrp: 1999,
    warranty: "1 Year",
    shortDescription: "Two-tube quartz heater with tip-over safety.",
    fullDescription: "Compact quartz heater for bedrooms and study rooms. Two heat settings and a safety switch.",
    imageUrl: "https://example.com/images/quartz-heater.webp",
    galleryUrls: ["https://example.com/images/quartz-heater-side.webp"],
    features: ["2 Quartz Tubes", "Tip-over Safety", "Carry Handle"],
    highlights: [{ title: "Tip-over safety", text: "Power cuts off if the heater falls." }],
    specs: [{ key: "Power", value: "400W / 800W" }, { key: "Voltage", value: "220-240V AC" }],
    colours: [{ name: "Black", hex: "#111111" }],
    featured: true,
    published: true,
    order: 1,
  },
  {
    title: "Digital Induction Cooktop 2000W",
    sku: "CS-IC-002",
    category: "Induction Cooktops",
    price: "",
    mrp: "",
    warranty: "1 Year",
    shortDescription: "Touch-control induction cooktop with preset menus.",
    fullDescription: "",
    imageUrl: "",
    galleryUrls: [],
    features: ["Touch Controls", "Auto Shut-off"],
    highlights: [],
    specs: [{ key: "Power", value: "2000W" }],
    colours: [],
    featured: false,
    published: true,
    order: 2,
  },
];
