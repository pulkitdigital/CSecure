import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getCategories, getProducts } from "../lib/api";
import ProductCard from "../components/ProductCard";
import { PageHero } from "../components/Sections";

const SORTS = {
  default: { label: "Recommended", fn: null },
  "price-asc": { label: "Price: low to high", fn: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) },
  "price-desc": { label: "Price: high to low", fn: (a, b) => (b.price ?? -1) - (a.price ?? -1) },
  name: { label: "Name A–Z", fn: (a, b) => a.title.localeCompare(b.title) },
};

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const active = params.get("category") || "all";
  const search = params.get("q") || "";
  const sort = SORTS[params.get("sort")] ? params.get("sort") : "default";

  useEffect(() => {
    Promise.all([getProducts({ publishedOnly: true }), getCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch((err) => {
        console.error(err);
        setError("Products could not be loaded. Please refresh the page.");
      })
      .finally(() => setLoading(false));
  }, []);

  const setParam = (key, value, fallback) => {
    const next = new URLSearchParams(params);
    if (!value || value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const countFor = (slug) => products.filter((p) => p.categorySlug === slug).length;
  // Only categories that have at least one published product get a filter.
  const usedCategories = categories.filter((c) => countFor(c.slug) > 0);
  const activeCategory = categories.find((c) => c.slug === active);

  useEffect(() => {
    document.title = `${activeCategory ? activeCategory.name : "All products"} | CSecure`;
  }, [activeCategory]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (active !== "all" && p.categorySlug !== active) return false;
      if (!q) return true;
      return [p.title, p.sku, p.category, p.shortDescription, ...(p.features || [])].join(" ").toLowerCase().includes(q);
    });
    return SORTS[sort].fn ? [...list].sort(SORTS[sort].fn) : list;
  }, [products, active, search, sort]);

  return (
    <>
      <PageHero
        eyebrow="Our products"
        title={activeCategory ? activeCategory.name : "The complete"}
        gold={activeCategory ? "" : "CSecure range"}
        text={activeCategory?.description || "Room heaters, cooktops, kettles and irons. Open any product for full specifications."}
        crumbs={activeCategory ? [{ label: "Products", to: "/products" }, { label: activeCategory.name }] : [{ label: "Products" }]}
      />

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="toolbar">
            <div className="tabs">
              <button className={`tab${active === "all" ? " active" : ""}`} onClick={() => setParam("category", "", "")}>
                All{active === "all" && !loading && <span className="tab-count">{shown.length}</span>}
              </button>
              {usedCategories.map((c) => (
                <button key={c.slug} className={`tab${active === c.slug ? " active" : ""}`} onClick={() => setParam("category", c.slug, "")}>
                  {c.name}{active === c.slug && !loading && <span className="tab-count">{shown.length}</span>}
                </button>
              ))}
            </div>
            <div className="toolbar-right">
              <input type="search" placeholder="Search products…" value={search} onChange={(e) => setParam("q", e.target.value, "")} aria-label="Search products" />
              <select value={sort} onChange={(e) => setParam("sort", e.target.value, "default")} aria-label="Sort products">
                {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="page-loader"><span /></div>
          ) : error ? (
            <p className="empty">{error}</p>
          ) : shown.length === 0 ? (
            <p className="empty">No products match “{search}”.</p>
          ) : (
            <div className="grid">
              {shown.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
