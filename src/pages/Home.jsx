import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCategories, getCategoryCounts, getProducts } from "../lib/api";
import { optimizedUrl } from "../lib/upload";
import ProductCard from "../components/ProductCard";
import EnquiryForm from "../components/EnquiryForm";
import HeroVideo from "../components/HeroVideo";
import { ArrowRight } from "../components/Icons";
import TrustMarquee from "../components/TrustMarquee";
import { BrandRow, ServicePillars } from "../components/Sections";

const IMG = "https://oceanic-blueviolet-salamander-86.hostingersite.com/wp-content/uploads/2026/12/";
const HOME_LIMIT = 8;

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");

  useEffect(() => {
    document.title = "CSecure | Room Heaters, Cooktops, Kettles & Irons";
    Promise.all([getProducts({ publishedOnly: true }), getCategories(), getCategoryCounts({ publishedOnly: true })])
      .then(([p, c, n]) => {
        setProducts(p);
        setCategories(c);
        setCounts(n);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const homeCategories = categories.filter((c) => c.showOnHome !== false && counts[c.slug]);

  // "All" shows featured products first, then the rest in admin order.
  const shown = useMemo(() => {
    const list =
      tab === "all"
        ? [...products.filter((p) => p.featured), ...products.filter((p) => !p.featured)]
        : products.filter((p) => p.categorySlug === tab);
    return list.slice(0, HOME_LIMIT);
  }, [products, tab]);

  return (
    <>
      <HeroVideo
        stats={
          <div className="hero-stats">
            <div><b>1 Yr</b><span>Warranty on select models</span></div>
            <div><b>In-house</b><span>Repair &amp; service</span></div>
            <div><b>Genuine</b><span>Spare parts</span></div>
          </div>
        }
      />

      <TrustMarquee />

      <section className="section">
        <div className="wrap">
          <div className="section-head reveal">
            <div><span className="eyebrow">Shop by category</span><h2>Explore the <span className="gold-text">CSecure</span> range</h2></div>
            <p>Appliances for everyday cooking, comfort and garment care.</p>
          </div>
          <div className="cats">
            {homeCategories.map((c) => (
              <Link to={`/products?category=${c.slug}`} className="cat reveal" key={c.slug}>
                <div className="thumb">
                  {c.coverImage ? <img src={optimizedUrl(c.coverImage)} alt={c.name} loading="lazy" /> : <span className="thumb-empty">{c.name[0]}</span>}
                </div>
                <h3>{c.name}</h3>
                <span className="count">View products <ArrowRight /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="products" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head reveal">
            <div><span className="eyebrow">Our products</span><h2>Built for <span className="gold-text">everyday use</span></h2></div>
            <div className="tabs">
              <button className={`tab${tab === "all" ? " active" : ""}`} onClick={() => setTab("all")}>All</button>
              {homeCategories.map((c) => (
                <button key={c.slug} className={`tab${tab === c.slug ? " active" : ""}`} onClick={() => setTab(c.slug)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="page-loader"><span /></div>
          ) : shown.length === 0 ? (
            <p className="empty">Products will appear here soon.</p>
          ) : (
            <div className="grid">
              {shown.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
          )}
          <div className="center-cta">
            <Link to={tab === "all" ? "/products" : `/products?category=${tab}`} className="btn btn-ghost">
              View all products <ArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap promos">
          <div className="promo dark reveal">
            <div className="txt">
              <span className="eyebrow">Cooktops</span>
              <h3>Made for the way <span className="gold-text">India cooks.</span></h3>
              <p>One-touch Dosa, Chapati, Milk and Rice presets. Select models work with any flat-bottom vessel.</p>
              <Link to="/products?category=induction-cooktops" className="btn btn-gold">Explore Cooktops</Link>
            </div>
            <div className="pic"><img src={`${IMG}8-840x840.webp`} alt="CSecure digital induction cooktop" loading="lazy" /></div>
          </div>
          <div className="promo gold reveal">
            <div className="txt">
              <span className="eyebrow">Room heaters</span>
              <h3>Warm in seconds, quiet all night.</h3>
              <p>Quartz, halogen, sun and fan heaters with tip-over and overheat protection.</p>
              <Link to="/products?category=room-heaters" className="btn">Explore Heaters</Link>
            </div>
            <div className="pic"><img src={`${IMG}4-840x840.webp`} alt="CSecure sun room heater" loading="lazy" /></div>
          </div>
        </div>
      </section>

      <ServicePillars />
      <div style={{ height: 96 }} />
      <BrandRow />

      <section className="section" id="contact" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <EnquiryForm />
        </div>
      </section>
    </>
  );
}
