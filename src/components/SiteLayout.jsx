import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import MailButton from "./MailButton";
import { CONTACT, LOGO_URL } from "../lib/config";
import { ArrowUpRight, Close, Menu } from "./Icons";

const MENU = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products" },
  { to: "/#service", label: "Sales & Service", hash: true },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

/** Scroll to top on page change, or to #section when the URL has a hash. */
function useScrollHandling() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }, 80);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
}

/** Fade-in on scroll for every `.reveal` element, including ones rendered later. */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1 }
    );
    const scan = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
}

function Header() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => setOpen(false), [pathname, hash]);

  return (
    <header>
      <div className="wrap nav">
        <Link to="/" className="logo" aria-label="CSecure home">
          <img src={LOGO_URL} alt="CSecure" />
        </Link>
        <ul className={`menu${open ? " open" : ""}`}>
          {MENU.map((item) => (
            <li key={item.to}>
              {item.hash ? (
                <Link to={item.to} className={pathname === "/" && hash === "#service" ? "active" : ""}>
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive && !(item.end && hash) ? "active" : "")}
                >
                  {item.label}
                </NavLink>
              )}
            </li>
          ))}
        </ul>
        <div className="nav-cta">
          <Link to="/contact" className="btn btn-gold">Enquire Now</Link>
          <button className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? <Close /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Topbar() {
  return (
    <div className="topbar">
      <div className="wrap">
        <span>
          CSecure is a brand of{" "}
          <a href={CONTACT.companyUrl} target="_blank" rel="noopener noreferrer">{CONTACT.company}</a>
          <span className="hide-sm"> &nbsp;·&nbsp; {CONTACT.hours}</span>
        </span>
        <span>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </span>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <div>
            <img src={LOGO_URL} alt="CSecure" />
            <p>Room heaters, cooktops, kettles and irons, with sales and after-sales service from one team in Prayagraj.</p>
          </div>
          <div>
            <h4>Products</h4>
            <ul>
              <li><Link to="/products?category=room-heaters">Room Heaters</Link></li>
              <li><Link to="/products?category=induction-cooktops">Induction Cooktops</Link></li>
              <li><Link to="/products?category=infrared-cooktops">Infrared Cooktops</Link></li>
              <li><Link to="/products?category=electric-kettles">Electric Kettles</Link></li>
              <li><Link to="/products?category=irons">Irons</Link></li>
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li><Link to="/#service">Sales &amp; Service</Link></li>
              <li><Link to="/contact?type=warranty">Warranty Support</Link></li>
              <li><Link to="/contact?type=dealer">Dealer Enquiry</Link></li>
              <li><Link to="/about">About CSecure</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
              <li>{CONTACT.hours}</li>
              <li>{CONTACT.address}</li>
            </ul>
          </div>
        </div>
        <div className="copy">
          <span>© {new Date().getFullYear()} {CONTACT.company} · CIN {CONTACT.cin}</span>
          <span>
            CSecure™ is a brand of{" "}
            <a href={CONTACT.companyUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold-2)" }}>
              {CONTACT.company} <ArrowUpRight />
            </a>
          </span>
          <span>
            Developed By{" "}
            <a href="https://bebeyond.digital" target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold-2)" }}>
              Bebeyond <ArrowUpRight />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function SiteLayout() {
  useScrollHandling();
  useReveal();
  return (
    <>
      <Topbar />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <MailButton />
    </>
  );
}
