import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { productFolder, uploadImage, validateImageFile } from "../../lib/upload";
import { slugify, SLUG_RE } from "../../lib/utils";
import TagInput from "./TagInput";
import { ColoursEditor, HighlightsEditor, SpecsEditor } from "./RowsEditor";
import { Close } from "../Icons";

const NEW_CATEGORY = "__new__";
const WARRANTY_OPTIONS = ["6 Months", "1 Year", "2 Years"];

const EMPTY = {
  title: "",
  slug: "",
  sku: "",
  categorySlug: "",
  order: 1,
  price: "",
  mrp: "",
  warranty: "",
  shortDescription: "",
  fullDescription: "",
  imageUrl: "",
  galleryUrls: [],
  features: [],
  colours: [],
  highlights: [],
  specs: [],
  featured: false,
  published: true,
};

function Field({ label, htmlFor, hint, error, children }) {
  return (
    <div className="a-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="err">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/**
 * Add / edit product form (same flow as TensoCraft's SolutionForm):
 * images are staged locally and only uploaded when Save is clicked.
 */
export default function ProductForm({
  initial,
  categories,
  takenSlugs = [],
  featureSuggestions = [],
  specKeySuggestions = [],
  isEdit = false,
  onSubmit, // async (data, { newCategoryName }) => void
}) {
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    ...initial,
    price: initial?.price ?? "",
    mrp: initial?.mrp ?? "",
  }));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [categoryChoice, setCategoryChoice] = useState(initial?.categorySlug || "");
  const [newCategory, setNewCategory] = useState("");
  const [errors, setErrors] = useState({});
  const [mainFile, setMainFile] = useState(null); // { file, preview }
  const [gallery, setGallery] = useState([]); // [{ id, file, preview }]
  const [progress, setProgress] = useState("");
  const [formError, setFormError] = useState("");
  const nextId = useRef(0);
  const previews = useRef(new Set());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const preview = (file) => {
    const url = URL.createObjectURL(file);
    previews.current.add(url);
    return url;
  };

  const set = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));
  const clearError = (key) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  const onTitle = (e) => {
    const title = e.target.value;
    setValues((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }));
    clearError("title");
  };

  const onMainFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return setFormError(problem);
    setFormError("");
    setMainFile({ file, preview: preview(file) });
    clearError("image");
  };

  const onGalleryFiles = (e) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const problem = files.map(validateImageFile).find(Boolean);
    if (problem) return setFormError(problem);
    setFormError("");
    setGallery((prev) => [...prev, ...files.map((file) => ({ id: nextId.current++, file, preview: preview(file) }))]);
  };

  const validate = () => {
    const e = {};
    const slug = values.slug.trim();
    if (!values.title.trim()) e.title = "Product name is required.";
    if (!slug) e.slug = "Slug is required.";
    else if (!SLUG_RE.test(slug)) e.slug = "Use lowercase letters, numbers and single hyphens only.";
    else if (takenSlugs.includes(slug)) e.slug = "Another product already uses this slug.";
    if (categoryChoice === NEW_CATEGORY && !slugify(newCategory)) e.category = "Type the new category name.";
    if (values.price !== "" && !(Number(values.price) >= 0)) e.price = "Enter a number, or leave empty.";
    if (values.mrp !== "" && !(Number(values.mrp) >= 0)) e.mrp = "Enter a number, or leave empty.";
    if (values.price !== "" && values.mrp !== "" && Number(values.mrp) < Number(values.price)) {
      e.mrp = "MRP should be equal to or higher than the selling price.";
    }
    if (values.published && !values.imageUrl && !mainFile) {
      e.image = "Add a main image to publish, or untick Published to save as a draft.";
    }
    if (values.specs.some((r) => Boolean(r.key.trim()) !== Boolean(r.value.trim()))) {
      e.specs = "Each specification needs both a name and a value.";
    }
    if (values.highlights.some((h) => !h.title.trim() && h.text.trim())) e.highlights = "Each highlight needs a heading.";
    if (values.colours.some((c) => !c.name.trim())) e.colours = "Give every colour a name, or remove it.";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setFormError("");

    const isNew = categoryChoice === NEW_CATEGORY;
    const categorySlug = isNew ? slugify(newCategory) : categoryChoice;
    const slug = values.slug.trim();
    const folder = productFolder(categorySlug, slug);
    const total = (mainFile ? 1 : 0) + gallery.length;
    let done = 0;
    let imageUrl = values.imageUrl;
    const galleryUrls = [...values.galleryUrls];

    // Each finished upload is kept, so a retry after an error never uploads twice.
    try {
      if (mainFile) {
        setProgress(`Uploading image ${++done} of ${total}…`);
        imageUrl = await uploadImage(mainFile.file, folder);
        setMainFile(null);
        set("imageUrl", imageUrl);
      }
      for (const item of gallery) {
        setProgress(`Uploading image ${++done} of ${total}…`);
        const url = await uploadImage(item.file, folder);
        galleryUrls.push(url);
        setGallery((prev) => prev.filter((g) => g.id !== item.id));
        setValues((prev) => ({ ...prev, galleryUrls: [...prev.galleryUrls, url] }));
      }
    } catch (err) {
      setProgress("");
      setFormError(`Upload failed: ${err.message} The product was not saved. You can retry.`);
      return;
    }

    setProgress("Saving…");
    try {
      await onSubmit(
        {
          ...values,
          slug,
          categorySlug,
          imageUrl,
          galleryUrls,
          price: values.price === "" ? null : Number(values.price),
          mrp: values.mrp === "" ? null : Number(values.mrp),
          specs: values.specs.filter((r) => r.key.trim() && r.value.trim()),
          highlights: values.highlights.filter((h) => h.title.trim()),
        },
        { newCategoryName: isNew ? newCategory.trim() : "" }
      );
    } catch (err) {
      setFormError(err.message || "Could not save. Please try again.");
    } finally {
      setProgress("");
    }
  };

  const busy = Boolean(progress);
  const mainSrc = mainFile?.preview || values.imageUrl;

  return (
    <form className="a-form" onSubmit={submit} noValidate>
      <div className="a-section">
        <h2>Basic details</h2>
        <div className="a-grid">
          <Field label="Product name *" htmlFor="title" error={errors.title}>
            <input id="title" value={values.title} onChange={onTitle} placeholder="CSECURE Quartz Room Heater - 400W/800W" />
          </Field>
          <Field
            label="Slug (URL) *"
            htmlFor="slug"
            error={errors.slug}
            hint={isEdit && values.slug !== initial?.slug ? "Changing the slug changes this product's page address." : `Page address: /products/${values.slug || "your-slug"}`}
          >
            <input
              id="slug"
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase());
                clearError("slug");
              }}
            />
          </Field>
          <Field label="Category" htmlFor="category" error={errors.category} hint="Manage categories in the Categories tab, or add a new one here.">
            <select id="category" value={categoryChoice} onChange={(e) => { setCategoryChoice(e.target.value); clearError("category"); }}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              <option value={NEW_CATEGORY}>+ Add new category…</option>
            </select>
            {categoryChoice === NEW_CATEGORY && (
              <input style={{ marginTop: 8 }} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="e.g. Ceiling Fans" maxLength={40} autoFocus aria-label="New category name" />
            )}
          </Field>
          <Field label="SKU / model code" htmlFor="sku" hint="Optional, e.g. CSECURE-001. Shown on the product page.">
            <input id="sku" value={values.sku} onChange={(e) => set("sku", e.target.value)} />
          </Field>
          <Field label="Display order" htmlFor="order" hint="Lower numbers appear first.">
            <input id="order" type="number" value={values.order} onChange={(e) => set("order", e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="a-section">
        <h2>Price &amp; warranty</h2>
        <div className="a-grid three">
          <Field label="Selling price (₹)" htmlFor="price" error={errors.price} hint="Leave empty to hide the price.">
            <input id="price" type="number" min="0" step="any" value={values.price} onChange={(e) => { set("price", e.target.value); clearError("price"); }} placeholder="1499" />
          </Field>
          <Field label="MRP (₹)" htmlFor="mrp" error={errors.mrp} hint="Shown struck-through with % off.">
            <input id="mrp" type="number" min="0" step="any" value={values.mrp} onChange={(e) => { set("mrp", e.target.value); clearError("mrp"); }} placeholder="1999" />
          </Field>
          <Field label="Warranty" htmlFor="warranty" hint="e.g. 1 Year. Leave empty if none.">
            <input id="warranty" list="warranty-options" value={values.warranty} onChange={(e) => set("warranty", e.target.value)} />
            <datalist id="warranty-options">{WARRANTY_OPTIONS.map((w) => <option key={w} value={w} />)}</datalist>
          </Field>
        </div>
      </div>

      <div className="a-section">
        <h2>Description</h2>
        <div className="a-form" style={{ gap: 18 }}>
          <Field label="Short description" htmlFor="short" hint="One or two lines, shown near the top of the product page.">
            <textarea id="short" rows={2} style={{ minHeight: 70 }} value={values.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} />
          </Field>
          <Field label="Full description" htmlFor="full" hint="Shown under 'Product description'. Leave a blank line between paragraphs.">
            <textarea id="full" rows={6} value={values.fullDescription} onChange={(e) => set("fullDescription", e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="a-section">
        <h2>Images</h2>
        <Field label="Main image *" htmlFor="mainImage" error={errors.image} hint="Card thumbnail and first photo on the product page. Uploaded when you click Save.">
          {mainSrc && (
            <div className="a-images">
              <div className="a-img big">
                <img src={mainSrc} alt="Main" />
                {mainFile && <span className="new">NEW</span>}
              </div>
            </div>
          )}
          <label className="a-btn sm file-btn">
            {mainSrc ? "Change main image" : "Choose main image"}
            <input id="mainImage" type="file" accept="image/*" onChange={onMainFile} disabled={busy} />
          </label>
        </Field>
        <div style={{ height: 22 }} />
        <Field label="Gallery images" htmlFor="gallery" hint="Extra photos for the product page. You can select several at once.">
          {(values.galleryUrls.length > 0 || gallery.length > 0) && (
            <div className="a-images">
              {values.galleryUrls.map((url, i) => (
                <div className="a-img" key={url + i}>
                  <img src={url} alt={`Gallery ${i + 1}`} />
                  <button type="button" className="x" aria-label="Remove image" onClick={() => set("galleryUrls", values.galleryUrls.filter((_, j) => j !== i))}><Close /></button>
                </div>
              ))}
              {gallery.map((g) => (
                <div className="a-img" key={g.id}>
                  <img src={g.preview} alt={g.file.name} />
                  <span className="new">NEW</span>
                  <button type="button" className="x" aria-label="Remove image" onClick={() => setGallery((prev) => prev.filter((x) => x.id !== g.id))}><Close /></button>
                </div>
              ))}
            </div>
          )}
          <label className="a-btn sm file-btn">
            + Add gallery images
            <input id="gallery" type="file" accept="image/*" multiple onChange={onGalleryFiles} disabled={busy} />
          </label>
        </Field>
      </div>

      <div className="a-section">
        <h2>Features, highlights &amp; specifications</h2>
        <div className="a-form" style={{ gap: 22 }}>
          <Field label="Key features" htmlFor="features" hint="Short badges like Tip-over Safety or 8 Presets. Press Enter or comma after each.">
            <TagInput id="features" value={values.features} onChange={(v) => set("features", v)} suggestions={featureSuggestions} placeholder="Tip-over Safety, Timer…" />
          </Field>
          <Field label="Available colours" htmlFor="colours" error={errors.colours} hint="Optional. Shown as colour dots.">
            <ColoursEditor value={values.colours} onChange={(v) => { set("colours", v); clearError("colours"); }} />
          </Field>
          <Field label="Key highlights" htmlFor="highlights" error={errors.highlights} hint="A heading and one line each, shown as a list on the product page.">
            <HighlightsEditor value={values.highlights} onChange={(v) => { set("highlights", v); clearError("highlights"); }} />
          </Field>
          <Field label="Specifications" htmlFor="specs" error={errors.specs} hint="Shown as a table on the product page.">
            <SpecsEditor value={values.specs} onChange={(v) => { set("specs", v); clearError("specs"); }} keySuggestions={specKeySuggestions} />
          </Field>
        </div>
      </div>

      <div className="a-section">
        <h2>Visibility</h2>
        <div className="a-form" style={{ gap: 14 }}>
          <label className="a-check">
            <input type="checkbox" checked={values.published} onChange={(e) => { set("published", e.target.checked); clearError("image"); }} style={{ width: 17, height: 17, accentColor: "#d4af37" }} />
            <span>Published<small>Visible on the public website. Untick to keep it as a draft.</small></span>
          </label>
          <label className="a-check">
            <input type="checkbox" checked={values.featured} onChange={(e) => set("featured", e.target.checked)} style={{ width: 17, height: 17, accentColor: "#d4af37" }} />
            <span>Featured<small>Shown first in the home page "Our products" section.</small></span>
          </label>
        </div>
      </div>

      {formError && <div className="a-alert" role="alert">{formError}</div>}

      <div className="a-footer">
        {progress && <span className="progress">{progress}</span>}
        <Link to="/admin" className="a-btn">Cancel</Link>
        <button type="submit" className="a-btn gold" disabled={busy}>
          {busy ? "Please wait…" : isEdit ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
