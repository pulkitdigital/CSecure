import { CONTACT, WEB3FORMS_KEY } from "./config";
import { formatPrice } from "./utils";

/** mailto: link that opens the visitor's mail app with the subject and message filled in. */
export function mailUrl(subject, text) {
  const body = text.replace(/\n/g, "\r\n"); // mail apps expect CRLF line breaks
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Public page link, left out while the site runs on this computer (a localhost link is useless to the team). */
function pageLink(path) {
  const { hostname, origin } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1") return "";
  return origin + path;
}

/** Product enquiry message with the product's main details. */
function productMessage(p) {
  const lines = ["Hello CSecure team, I want to enquire about this product:", "", p.title];
  if (p.sku) lines.push(`Model: ${p.sku}`);
  if (p.category) lines.push(`Category: ${p.category}`);
  const price = Number.isFinite(p.price) ? p.price : p.mrp;
  if (Number.isFinite(price)) lines.push(`Price shown: ${formatPrice(price)}`);
  if (p.colours?.length) lines.push(`Colours: ${p.colours.map((c) => c.name).join(", ")}`);
  if (p.warranty) lines.push(`Warranty: ${p.warranty}`);
  // Skip specs that repeat what is already in the message.
  const specs = (p.specs || []).filter((s) => s.key && s.value && !/colou?r|product type|model/i.test(s.key)).slice(0, 4);
  if (specs.length) {
    lines.push("", "Key specs:");
    specs.forEach((s) => lines.push(`- ${s.key}: ${s.value}`));
  }
  const link = pageLink(`/products/${p.slug}`);
  if (link) lines.push("", link);
  lines.push("", "Please share the price, availability and dealer details.");
  return lines.join("\n");
}

export function productMailUrl(p) {
  return mailUrl(`Product enquiry: ${p.title}`, productMessage(p));
}

/** Message built from the enquiry form. */
export function enquiryMessage(v) {
  const lines = ["Hello CSecure team, new enquiry from the website:", ""];
  lines.push(`Name: ${v.name}`);
  if (v.contact) lines.push(`Phone: ${v.contact}`);
  lines.push(`Looking for: ${v.lookingFor}`);
  lines.push(`Need help with: ${v.type}`);
  lines.push(`Product: ${v.product || "Not sure / not listed"}`);
  if (v.message) lines.push("", v.message);
  return lines.join("\n");
}

/** Same enquiry as a mailto: link, used when the server could not send it. */
export function enquiryMailUrl(v) {
  return mailUrl(`Website enquiry (${v.lookingFor}): ${v.name}`, enquiryMessage(v));
}

/** Date and time in India, e.g. "Mon, 21 Dec 2026, 4:35 PM IST". */
function indiaTime() {
  const t = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${t.replace(/\b(am|pm)\b/, (m) => m.toUpperCase())} IST`;
}

/**
 * Sends the enquiry to the team's Gmail through Web3Forms. Throws if it was not sent.
 * Web3Forms lists every field below as a row in the email, in this order, so the keys are written as labels.
 */
export async function sendEnquiryMail(v, website = "") {
  if (website) return; // hidden field filled in: a bot. Act as if it was sent.
  const urgent = v.lookingFor === "Service";
  // "9621195498" -> "+91 96211 95498", so phone apps pick it up as a number to call.
  const digits = v.contact.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const phone = digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : v.contact.trim();
  const site = pageLink("/");
  const payload = {
    access_key: WEB3FORMS_KEY,
    subject: `[CSecure] ${v.lookingFor} enquiry · ${v.type} · ${v.name}`,
    from_name: "CSecure Website",
    "Enquiry": `${urgent ? "🔧" : "🛒"} ${v.lookingFor.toUpperCase()}: ${v.type}`,
    "Customer name": v.name,
    "Phone": phone,
    "Product": v.product,
    "Message": v.message?.trim() || "(No message written)",
    "Received on": indiaTime(),
    "Next step": urgent
      ? "Call the customer, confirm the model and purchase date, and log the service request."
      : "Call the customer with price, availability and the nearest dealer.",
  };
  if (site) payload["Sent from"] = site;
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) throw new Error(data.message || "Mail was not sent");
}
