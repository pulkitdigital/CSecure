import { useLocation } from "react-router-dom";
import { mailUrl } from "../lib/mail";
import { Mail } from "./Icons";

const SUBJECT = "Enquiry from the CSecure website";

// Prefilled message based on the page the visitor is on.
function buildMessage(pathname) {
  const page = document.title.replace(/\s*\|\s*CSecure.*$/, "").trim();
  if (pathname.startsWith("/products/") && page) {
    return `Hello CSecure team, I am interested in the ${page}. Please share the price, availability and dealer details.`;
  }
  if (pathname.startsWith("/products") && page && page !== "All products") {
    return `Hello CSecure team, I would like to know more about your ${page}. Please share the models, price and availability.`;
  }
  return "Hello CSecure team, I would like to know more about your products. Please share the details.";
}

export default function MailButton() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/admin")) return null;

  const open = (e) => {
    e.preventDefault();
    // Built on click, so it uses the title of the page that is open now.
    window.location.href = mailUrl(SUBJECT, buildMessage(pathname));
  };

  return (
    <a href={mailUrl(SUBJECT, buildMessage(pathname))} onClick={open} className="mail-float" aria-label="Email us">
      <Mail />
    </a>
  );
}
