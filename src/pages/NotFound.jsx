import { Link } from "react-router-dom";
import { ArrowRight } from "../components/Icons";

export default function NotFound() {
  return (
    <section className="section not-found">
      <div className="wrap">
        <span className="eyebrow">Error 404</span>
        <h1>This page <span className="gold-text">doesn't exist.</span></h1>
        <p>The link may be old, or the product may no longer be listed.</p>
        <div className="hero-ctas" style={{ justifyContent: "center" }}>
          <Link to="/products" className="btn btn-gold">Browse Products <ArrowRight /></Link>
          <Link to="/" className="btn btn-ghost">Go Home</Link>
        </div>
      </div>
    </section>
  );
}
