// Sections shared by Home, About and the inner pages.
import { Link } from "react-router-dom";
import { CONTACT } from "../lib/config";
import { ArrowRight, ArrowUpRight } from "./Icons";

export function PageHero({ eyebrow, title, gold, text, crumbs }) {
  return (
    <section className="page-hero">
      <div className="wrap">
        {crumbs && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            {crumbs.map((c) => (
              <span key={c.label}>
                {" / "}
                {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
              </span>
            ))}
          </nav>
        )}
        <span className="eyebrow">{eyebrow}</span>
        <h1>
          {title} {gold && <span className="gold-text">{gold}</span>}
        </h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}

const ICONS = {
  sales: <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6M10 20h.01M17 20h.01" />,
  repair: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />,
  parts: <><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z" /><path d="M9 12l2 2 4-4" /></>,
  warranty: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
};

const PILLARS = [
  ["sales", "Choosing a product", "Tell us the room, the cooking you do or the fabrics you press. We'll suggest the right model."],
  ["repair", "Repair & maintenance", "Inspection, troubleshooting and servicing for CSecure appliances."],
  ["parts", "Genuine parts", "Replacement components that match the original, fitted with care."],
  ["warranty", "Warranty claims", "Help with warranty claims and the purchase documents you'll need."],
];

export function ServicePillars() {
  return (
    <section className="section service" id="service">
      <div className="wrap">
        <div className="section-head reveal">
          <div>
            <span className="eyebrow">Sales &amp; service</span>
            <h2>Bought from us. <span className="gold-text">Looked after by us.</span></h2>
          </div>
          <p>The same team sells and services every CSecure product, so you deal with one place before and after you buy.</p>
        </div>
        <div className="pillars">
          {PILLARS.map(([icon, h, p], i) => (
            <div className="pillar reveal" key={h}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <div className="icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[icon]}</svg>
              </div>
              <h3>{h}</h3>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BrandRow() {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="wrap brand-row">
        <div className="brand-note reveal">
          <span className="eyebrow">The company behind CSecure</span>
          <p className="big">CSecure is a brand of <span className="gold-text">{CONTACT.company}</span>, based in Prayagraj, Uttar Pradesh.</p>
          <a href={CONTACT.companyUrl} className="text-link" target="_blank" rel="noopener noreferrer">Visit mkayy.in <ArrowUpRight /></a>
        </div>
        <div className="dealer reveal">
          <div>
            <span className="eyebrow">Dealers &amp; retailers</span>
            <h3>Stock CSecure in your store.</h3>
            <p>Ask our sales team about the range, availability and dealer terms.</p>
          </div>
          <Link to="/contact?type=dealer" className="btn">Become a Dealer <ArrowRight /></Link>
        </div>
      </div>
    </section>
  );
}
