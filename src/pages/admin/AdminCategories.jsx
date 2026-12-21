import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { deleteCategory, getCategories, getCategoryCounts, updateCategory } from "../../lib/api";
import { Plus } from "../../components/Icons";

export default function AdminCategories() {
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    Promise.all([getCategories(), getCategoryCounts()])
      .then(([c, n]) => {
        setCategories(c);
        setCounts(n);
      })
      .catch(() => setError("Could not load categories."))
      .finally(() => setLoading(false));
  }, []);

  const toggleHome = async (c) => {
    setBusy(c.slug);
    try {
      await updateCategory(c.slug, { showOnHome: !c.showOnHome });
      setCategories((list) => list.map((x) => (x.slug === c.slug ? { ...x, showOnHome: !c.showOnHome } : x)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete the category "${c.name}"? This cannot be undone.`)) return;
    setBusy(c.slug);
    setError("");
    try {
      await deleteCategory(c.slug);
      setCategories((list) => list.filter((x) => x.slug !== c.slug));
      setNotice(`"${c.name}" was deleted.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Categories</h1>
          <p>Create and organise product categories. A category with products can't be deleted.</p>
        </div>
        <Link to="/admin/categories/new" className="a-btn gold"><Plus /> Add category</Link>
      </div>

      {notice && <div className="a-alert success">{notice}</div>}
      {error && <div className="a-alert" role="alert">{error}</div>}

      {loading ? (
        <div className="page-loader"><span /></div>
      ) : categories.length === 0 ? (
        <div className="a-panel a-empty">No categories yet. <Link to="/admin/categories/new" style={{ color: "var(--gold-2)" }}>Add the first one</Link>.</div>
      ) : (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr><th /><th>Category</th><th>Products</th><th>On home page</th><th>Order</th><th /></tr>
            </thead>
            <tbody>
              {categories.map((c) => {
                const n = counts[c.slug] || 0;
                return (
                  <tr key={c.slug}>
                    <td>{c.coverImage ? <img className="a-thumb" src={c.coverImage} alt="" style={{ borderRadius: "50%" }} /> : <div className="a-thumb empty" style={{ borderRadius: "50%" }}>NO<br />IMAGE</div>}</td>
                    <td>
                      <Link to={`/admin/categories/${c.slug}/edit`} className="a-title">{c.name}</Link>
                      <div className="a-sub">{c.description || `/${c.slug}`}</div>
                    </td>
                    <td>
                      <Link to="/admin" state={null} className="a-sub" style={{ color: n ? "var(--gold-2)" : undefined }}>
                        {n} product{n === 1 ? "" : "s"}
                      </Link>
                    </td>
                    <td>
                      <button className={`pill ${c.showOnHome !== false ? "ok" : "draft"}`} disabled={busy === c.slug} onClick={() => toggleHome(c)}>
                        {c.showOnHome !== false ? "Shown" : "Hidden"}
                      </button>
                    </td>
                    <td>{c.order}</td>
                    <td>
                      <div className="a-row-actions">
                        <a className="a-btn sm" href={`/products?category=${c.slug}`} target="_blank" rel="noreferrer">View</a>
                        <Link className="a-btn sm" to={`/admin/categories/${c.slug}/edit`}>Edit</Link>
                        <button
                          className="a-btn sm danger"
                          disabled={busy === c.slug || n > 0}
                          title={n > 0 ? "Move or delete its products first" : "Delete category"}
                          onClick={() => remove(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
