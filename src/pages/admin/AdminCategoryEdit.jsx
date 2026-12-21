import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createCategory, getCategories, updateCategory } from "../../lib/api";
import CategoryForm from "../../components/admin/CategoryForm";
import { ArrowLeft } from "../../components/Icons";

export default function AdminCategoryEdit() {
  const { slug } = useParams();
  const isEdit = Boolean(slug);
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: "", category: null, all: [] });

  useEffect(() => {
    getCategories()
      .then((all) => {
        const category = isEdit ? all.find((c) => c.slug === slug) : null;
        setState({ loading: false, error: isEdit && !category ? "Category not found." : "", category, all });
      })
      .catch(() => setState((s) => ({ ...s, loading: false, error: "Could not load categories." })));
  }, [slug, isEdit]);

  if (state.loading) return <div className="page-loader"><span /></div>;
  if (state.error) {
    return <div className="a-panel a-empty">{state.error} <Link to="/admin/categories" style={{ color: "var(--gold-2)" }}>Back to categories</Link></div>;
  }

  const save = async (data) => {
    if (isEdit) await updateCategory(slug, data);
    else await createCategory(data);
    navigate("/admin/categories", { state: { notice: `"${data.name}" was ${isEdit ? "updated" : "added"}.` } });
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>{isEdit ? "Edit category" : "Add category"}</h1>
          <p>{isEdit ? state.category.name : "New categories appear on the website once they have a published product."}</p>
        </div>
        <Link to="/admin/categories" className="a-btn"><ArrowLeft /> All categories</Link>
      </div>
      <CategoryForm
        initial={isEdit ? state.category : undefined}
        isEdit={isEdit}
        takenSlugs={state.all.map((c) => c.slug)}
        onSubmit={save}
      />
    </>
  );
}
