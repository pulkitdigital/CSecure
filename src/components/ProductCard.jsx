import { Link } from "react-router-dom";
import { discountPercent, formatPrice } from "../lib/utils";
import { optimizedUrl } from "../lib/upload";
import { productMailUrl } from "../lib/mail";
import { Mail } from "./Icons";

export function Price({ price, mrp, large = false }) {
  if (!Number.isFinite(price) && !Number.isFinite(mrp)) return null;
  const off = discountPercent(price, mrp);
  const main = Number.isFinite(price) ? price : mrp;
  return (
    <div className={`price${large ? " price-lg" : ""}`}>
      <b>{formatPrice(main)}</b>
      {off > 0 && (
        <>
          <s>MRP {formatPrice(mrp)}</s>
          <em>{off}% off</em>
        </>
      )}
      {off === 0 && !Number.isFinite(price) && <small>MRP</small>}
    </div>
  );
}

export function Swatches({ colours }) {
  if (!colours?.length) return null;
  return (
    <div className="swatches">
      {colours.map((c) => (
        <i key={c.name} style={{ background: c.hex }} title={c.name} />
      ))}{" "}
      {colours.map((c) => c.name).join(" · ")}
    </div>
  );
}

/** Up to `limit` short feature badges. */
export function Chips({ product, limit = 3 }) {
  const chips = product.features || [];
  if (!chips.length) return null;
  return (
    <div className="chips">
      {chips.slice(0, limit).map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
  );
}

export default function ProductCard({ product }) {
  const url = `/products/${product.slug}`;
  return (
    <div className="card reveal">
      <Link to={url} className="img">
        {product.category && <span className="tag">{product.category}</span>}
        {product.imageUrl ? (
          <img src={optimizedUrl(product.imageUrl)} alt={product.title} loading="lazy" />
        ) : (
          <div className="img-empty">Photo coming soon</div>
        )}
      </Link>
      <div className="body">
        <h3>
          <Link to={url}>{product.title}</Link>
        </h3>
        <Price price={product.price} mrp={product.mrp} />
        <Swatches colours={product.colours} />
        <Chips product={product} />
        <div className="actions">
          <a href={productMailUrl(product)} className="a1 a-mail" aria-label={`Enquire about ${product.title} by email`}><Mail /> Enquire Now</a>
          <Link to={url} className="a2">View Details</Link>
        </div>
      </div>
    </div>
  );
}
