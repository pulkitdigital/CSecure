import { useState } from "react";
import { Link } from "react-router-dom";
import { CATEGORY_FOLDER, uploadImage, validateImageFile } from "../../lib/upload";
import { slugify, SLUG_RE } from "../../lib/utils";
import { Close } from "../Icons";

const EMPTY = { name: "", slug: "", description: "", coverImage: "", order: "", showOnHome: true };

export default function CategoryForm({ initial, isEdit = false, takenSlugs = [], onSubmit }) {
  const [values, setValues] = useState({ ...EMPTY, ...initial });
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [cover, setCover] = useState(null); // { file, preview }
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return setFormError(problem);
    setFormError("");
    if (cover) URL.revokeObjectURL(cover.preview);
    setCover({ file, preview: URL.createObjectURL(file) });
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    const slug = values.slug.trim();
    if (!values.name.trim()) e.name = "Category name is required.";
    if (!isEdit) {
      if (!slug) e.slug = "Slug is required.";
      else if (!SLUG_RE.test(slug)) e.slug = "Use lowercase letters, numbers and single hyphens only.";
      else if (takenSlugs.includes(slug)) e.slug = "Another category already uses this slug.";
    }
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    setFormError("");
    try {
      let coverImage = values.coverImage;
      if (cover) {
        coverImage = await uploadImage(cover.file, CATEGORY_FOLDER);
        URL.revokeObjectURL(cover.preview);
        setCover(null);
        set("coverImage", coverImage);
      }
      await onSubmit({ ...values, slug, coverImage });
    } catch (err) {
      setFormError(err.message || "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const src = cover?.preview || values.coverImage;

  return (
    <form className="a-form" onSubmit={submit} noValidate>
      <div className="a-section">
        <h2>Category details</h2>
        <div className="a-grid">
          <div className="a-field">
            <label htmlFor="name">Name *</label>
            <input
              id="name"
              value={values.name}
              maxLength={40}
              placeholder="Room Heaters"
              onChange={(e) => {
                const name = e.target.value;
                setValues((p) => ({ ...p, name, slug: isEdit || slugTouched ? p.slug : slugify(name) }));
              }}
            />
            {errors.name && <p className="err">{errors.name}</p>}
          </div>
          <div className="a-field">
            <label htmlFor="slug">Slug (URL) *</label>
            <input
              id="slug"
              value={values.slug}
              disabled={isEdit}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase());
              }}
            />
            {errors.slug ? (
              <p className="err">{errors.slug}</p>
            ) : (
              <p className="hint">{isEdit ? "The slug can't be changed after the category is created." : `Used in links: /products?category=${values.slug || "slug"}`}</p>
            )}
          </div>
          <div className="a-field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="desc">Short description</label>
            <input id="desc" value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="Quartz, halogen, sun and fan heaters" />
            <p className="hint">Shown under the category name on the home page.</p>
          </div>
          <div className="a-field">
            <label htmlFor="order">Display order</label>
            <input id="order" type="number" value={values.order} onChange={(e) => set("order", e.target.value)} placeholder="Auto (last)" />
            <p className="hint">Lower numbers appear first.</p>
          </div>
          <div className="a-field" style={{ alignSelf: "center" }}>
            <label className="a-check">
              <input type="checkbox" checked={values.showOnHome} onChange={(e) => set("showOnHome", e.target.checked)} style={{ width: 17, height: 17, accentColor: "#d4af37" }} />
              <span>Show on home page<small>In "Shop by category" and the product tabs.</small></span>
            </label>
          </div>
        </div>
      </div>

      <div className="a-section">
        <h2>Cover image</h2>
        {src && (
          <div className="a-images">
            <div className="a-img big">
              <img src={src} alt="Cover" />
              {cover && <span className="new">NEW</span>}
              <button
                type="button"
                className="x"
                aria-label="Remove cover"
                onClick={() => {
                  if (cover) URL.revokeObjectURL(cover.preview);
                  setCover(null);
                  set("coverImage", "");
                }}
              >
                <Close />
              </button>
            </div>
          </div>
        )}
        <label className="a-btn sm file-btn">
          {src ? "Change cover image" : "Choose cover image"}
          <input type="file" accept="image/*" onChange={onFile} disabled={busy} />
        </label>
        <p className="hint" style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>Round thumbnail on the home page. A square photo works best.</p>
      </div>

      {formError && <div className="a-alert" role="alert">{formError}</div>}

      <div className="a-footer">
        <Link to="/admin/categories" className="a-btn">Cancel</Link>
        <button type="submit" className="a-btn gold" disabled={busy}>
          {busy ? "Saving…" : isEdit ? "Save changes" : "Add category"}
        </button>
      </div>
    </form>
  );
}
