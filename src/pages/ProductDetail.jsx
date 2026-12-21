import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProducts, getPublishedProduct } from "../lib/api";
import { optimizedUrl } from "../lib/upload";
import { CONTACT } from "../lib/config";
import ProductCard, { Price, Swatches } from "../components/ProductCard";
import NotFound from "./NotFound";
import { Mail } from "../components/Icons";
import { productMailUrl } from "../lib/mail";

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | missing
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setActiveImg(0);
    getPublishedProduct(slug)
      .then(async (p) => {
        if (cancelled) return;
        if (!p) return setStatus("missing");
        setProduct(p);
        setStatus("ready");
        document.title = `${p.title} | CSecure`;
        const all = await getProducts({ publishedOnly: true });
        if (!cancelled) {
          const same = all.filter((x) => x.slug !== p.slug && x.categorySlug === p.categorySlug);
          const others = all.filter((x) => x.slug !== p.slug && x.categorySlug !== p.categorySlug);
          setRelated([...same, ...others].slice(0, 4));
        }
      })
      .catch(() => !cancelled && setStatus("missing"));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (status === "loading") return <div className="page-loader" style={{ minHeight: "60vh" }}><span /></div>;
  if (status === "missing") return <NotFound />;

  const images = [product.imageUrl, ...(product.galleryUrls || [])].filter(Boolean);
  const chips = product.features || [];
  const highlights = product.highlights || [];
  const specs = product.specs || [];
  const hasPrice = Number.isFinite(product.price) || Number.isFinite(product.mrp);

  return (
    <>
      <section className="section pd">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link> / <Link to="/products">Products</Link>
            {product.category && (
              <> / <Link to={`/products?category=${product.categorySlug}`}>{product.category}</Link></>
            )}
          </nav>

          <div className="pd-grid">
            <div className="pd-gallery">
              <div className="pd-main">
                {images.length ? (
                  <img src={optimizedUrl(images[activeImg] || images[0])} alt={product.title} />
                ) : (
                  <div className="img-empty">Photo coming soon</div>
                )}
              </div>
              {images.length > 1 && (
                <div className="pd-thumbs">
                  {images.map((src, i) => (
                    <button key={src + i} className={i === activeImg ? "active" : ""} onClick={() => setActiveImg(i)} aria-label={`Show image ${i + 1}`}>
                      <img src={optimizedUrl(src)} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pd-info">
              {product.category && <span className="eyebrow">{product.category}</span>}
              <h1>{product.title}</h1>
              {product.sku && <div className="pd-sku">Model: {product.sku}</div>}
              <Price price={product.price} mrp={product.mrp} large />
              {product.shortDescription && <p className="pd-short">{product.shortDescription}</p>}

              {product.colours?.length > 0 && (
                <div className="pd-block">
                  <h4>Available colours</h4>
                  <Swatches colours={product.colours} />
                </div>
              )}

              {chips.length > 0 && (
                <div className="pd-block">
                  <h4>At a glance</h4>
                  <div className="chips">{chips.map((c) => <span key={c}>{c}</span>)}</div>
                </div>
              )}

              <div className="pd-assure">
                {product.warranty && <div><b>{product.warranty}</b><span>Warranty</span></div>}
                <div><b>Service</b><span>Repairs by our team</span></div>
                <div><b>Sold by</b><span>{CONTACT.company}</span></div>
              </div>

              <div className="pd-ctas">
                <a href={productMailUrl(product)} className="btn btn-mail">
                  <Mail /> Enquire by Email
                </a>
                <Link to="/contact?type=service" className="btn btn-ghost">Request Service</Link>
              </div>
              <p className="pd-note">{hasPrice ? "" : "Ask us for the price and the nearest place to buy. "}Opens your email with this product's details filled in.</p>
            </div>
          </div>

          {(product.fullDescription || highlights.length > 0 || specs.length > 0) && (
            <div className="pd-details">
              <div className="pd-desc">
                {product.fullDescription && (
                  <>
                    <h2>Overview</h2>
                    {product.fullDescription.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
                  </>
                )}
                {highlights.length > 0 && (
                  <ul className="hl">
                    {highlights.map((h) => (
                      <li key={h.title}><div><h3>{h.title}</h3>{h.text && <p>{h.text}</p>}</div></li>
                    ))}
                  </ul>
                )}
              </div>
              {specs.length > 0 && (
                <div className="pd-specs">
                  <h2>Specifications</h2>
                  <table>
                    <tbody>
                      {product.sku && <tr><th>Model</th><td>{product.sku}</td></tr>}
                      {specs.map((s) => <tr key={s.key}><th>{s.key}</th><td>{s.value}</td></tr>)}
                      {product.warranty && <tr><th>Warranty</th><td>{product.warranty}</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div><span className="eyebrow">More from CSecure</span><h2>You may also <span className="gold-text">like</span></h2></div>
            </div>
            <div className="grid">
              {related.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
