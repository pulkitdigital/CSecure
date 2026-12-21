import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { deleteProduct, getCategories, getProducts, patchProduct } from "../../lib/api";
import { formatPrice } from "../../lib/utils";
import { ArrowLeft, ArrowRight, Plus, Star } from "../../components/Icons";

const PAGE_SIZE = 25;
const EMPTY_FILTERS = { search: "", category: "", status: "all", needsImage: false };

export default function AdminProducts() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([getProducts(), getCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch((err) => {
        console.error(err);
        setError("Could not load products.");
      })
      .finally(() => setLoading(false));
  }, []);

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const stats = useMemo(() => {
    const published = products.filter((p) => p.published !== false).length;
    return {
      total: products.length,
      published,
      drafts: products.length - published,
      featured: products.filter((p) => p.featured).length,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !`${p.title} ${p.slug}`.toLowerCase().includes(q)) return false;
      if (filters.category === "__none__" ? p.categorySlug : filters.category && p.categorySlug !== filters.category) return false;
      if (filters.status === "published" && p.published === false) return false;
      if (filters.status === "draft" && p.published !== false) return false;
      if (filters.status === "featured" && !p.featured) return false;
      if (filters.needsImage && p.imageUrl) return false;
      return true;
    });
  }, [products, filters]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const patch = async (p, changes, failMsg) => {
    setBusyId(p.id);
    setError("");
    try {
      await patchProduct(p.id, changes);
      setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, ...changes } : x)));
    } catch (err) {
      setError(err.message || failMsg);
    } finally {
      setBusyId(null);
    }
  };

  const togglePublish = (p) => {
    const publishing = p.published === false;
    if (publishing && !p.imageUrl) {
      setError(`"${p.title}" needs a main image before it can be published. Edit it to add one.`);
      return;
    }
    patch(p, { published: publishing }, "Could not change status.");
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    setBusyId(p.id);
    setError("");
    try {
      await deleteProduct(p.id);
      setProducts((list) => list.filter((x) => x.id !== p.id));
      setNotice(`"${p.title}" was deleted.`);
    } catch (err) {
      setError(err.message || "Could not delete.");
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = filters.search || filters.category || filters.status !== "all" || filters.needsImage;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Products</h1>
          <p>Add, edit, publish or delete products shown on the website.</p>
        </div>
        <Link to="/admin/products/new" className="a-btn gold"><Plus /> Add product</Link>
      </div>

      <div className="a-stats">
        <div className="a-stat"><b>{stats.total}</b><span>Total products</span></div>
        <div className="a-stat"><b>{stats.published}</b><span>Published</span></div>
        <div className="a-stat"><b>{stats.drafts}</b><span>Drafts</span></div>
        <div className="a-stat"><b>{stats.featured}</b><span>Featured</span></div>
      </div>

      {notice && <div className="a-alert success">{notice}</div>}
      {error && <div className="a-alert" role="alert">{error}</div>}

      <div className="a-filters">
        <input type="search" placeholder="Search by name or slug…" value={filters.search} onChange={(e) => setFilter("search", e.target.value)} />
        <select value={filters.category} onChange={(e) => setFilter("category", e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          <option value="__none__">No category</option>
        </select>
        <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="featured">Featured</option>
        </select>
        <label className="chk">
          <input type="checkbox" checked={filters.needsImage} onChange={(e) => setFilter("needsImage", e.target.checked)} />
          Needs image
        </label>
        {hasFilters && <button className="a-btn sm" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>Clear filters</button>}
      </div>

      {loading ? (
        <div className="page-loader"><span /></div>
      ) : filtered.length === 0 ? (
        <div className="a-panel a-empty">
          {products.length === 0 ? (
            <>No products yet. <Link to="/admin/products/new" style={{ color: "var(--gold-2)" }}>Add your first product</Link> or use Import.</>
          ) : (
            "No products match these filters."
          )}
        </div>
      ) : (
        <>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th />
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th title="Featured on the home page">Featured</th>
                  <th>Order</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const draft = p.published === false;
                  const busy = busyId === p.id;
                  return (
                    <tr key={p.id}>
                      <td>
                        {p.imageUrl ? <img className="a-thumb" src={p.imageUrl} alt="" /> : <div className="a-thumb empty">NO<br />IMAGE</div>}
                      </td>
                      <td>
                        <Link to={`/admin/products/${p.id}/edit`} className="a-title">{p.title}</Link>
                        <div className="a-sub">/{p.slug}</div>
                      </td>
                      <td>{p.category || <span className="a-sub">—</span>}</td>
                      <td>
                        {Number.isFinite(p.price) ? formatPrice(p.price) : <span className="a-sub">—</span>}
                        {Number.isFinite(p.mrp) && <div className="a-sub">MRP {formatPrice(p.mrp)}</div>}
                      </td>
                      <td>
                        <button className={`pill ${draft ? "draft" : "ok"}`} disabled={busy} onClick={() => togglePublish(p)} title={draft ? "Click to publish" : "Click to move to drafts"}>
                          {draft ? "Draft" : "Published"}
                        </button>
                      </td>
                      <td>
                        <button className={`star${p.featured ? " on" : ""}`} disabled={busy} onClick={() => patch(p, { featured: !p.featured }, "Could not change featured.")} aria-label={p.featured ? "Remove from featured" : "Mark as featured"}>
                          <Star filled={p.featured} />
                        </button>
                      </td>
                      <td>{p.order}</td>
                      <td>
                        <div className="a-row-actions">
                          {!draft && <a className="a-btn sm" href={`/products/${p.slug}`} target="_blank" rel="noreferrer">View</a>}
                          <Link className="a-btn sm" to={`/admin/products/${p.id}/edit`}>Edit</Link>
                          <button className="a-btn sm danger" disabled={busy} onClick={() => remove(p)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="a-pager">
            <span>Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
            {pages > 1 && (
              <span style={{ display: "flex", gap: 6 }}>
                <button className="a-btn sm" disabled={current === 1} onClick={() => setPage(current - 1)}><ArrowLeft /> Prev</button>
                <button className="a-btn sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next <ArrowRight /></button>
              </span>
            )}
          </div>
        </>
      )}
    </>
  );
}
