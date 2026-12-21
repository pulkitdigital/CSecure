import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createProduct, getCategories, getProducts, updateProduct } from "../../lib/api";
import ProductForm from "../../components/admin/ProductForm";
import { ArrowLeft } from "../../components/Icons";

export default function AdminProductEdit() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: "", product: null, all: [], categories: [] });

  useEffect(() => {
    Promise.all([getProducts(), getCategories()])
      .then(([all, categories]) => {
        const product = isEdit ? all.find((p) => p.id === id) : null;
        setState({
          loading: false,
          error: isEdit && !product ? "Product not found. It may have been deleted." : "",
          product,
          all,
          categories,
        });
      })
      .catch(() => setState((s) => ({ ...s, loading: false, error: "Could not load data." })));
  }, [id, isEdit]);

  if (state.loading) return <div className="page-loader"><span /></div>;
  if (state.error) {
    return (
      <div className="a-panel a-empty">
        {state.error} <Link to="/admin" style={{ color: "var(--gold-2)" }}>Back to products</Link>
      </div>
    );
  }

  const others = state.all.filter((p) => p.id !== id);
  const featureSuggestions = [...new Set(state.all.flatMap((p) => p.features || []))].sort();
  const specKeySuggestions = [...new Set(state.all.flatMap((p) => (p.specs || []).map((s) => s.key)))].sort();
  const nextOrder = state.all.reduce((m, p) => Math.max(m, Number(p.order) || 0), 0) + 1;

  const save = async (data, opts) => {
    if (isEdit) await updateProduct(id, data, opts);
    else await createProduct(data, opts);
    navigate("/admin", { state: { notice: `"${data.title}" was ${isEdit ? "updated" : "added"}.` } });
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>{isEdit ? "Edit product" : "Add product"}</h1>
          <p>{isEdit ? state.product.title : "Fill in the details. Fields marked * are required."}</p>
        </div>
        <Link to="/admin" className="a-btn"><ArrowLeft /> All products</Link>
      </div>
      <ProductForm
        key={id || "new"}
        initial={isEdit ? state.product : { order: nextOrder }}
        categories={state.categories}
        takenSlugs={others.map((p) => p.slug)}
        featureSuggestions={featureSuggestions}
        specKeySuggestions={specKeySuggestions}
        isEdit={isEdit}
        onSubmit={save}
      />
    </>
  );
}
