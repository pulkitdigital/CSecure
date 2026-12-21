import { useEffect } from "react";
import { Link } from "react-router-dom";
import { BrandRow, PageHero, ServicePillars } from "../components/Sections";
import { ArrowRight } from "../components/Icons";

const IMG = "https://oceanic-blueviolet-salamander-86.hostingersite.com/wp-content/uploads/2026/12/";

export default function About() {
  useEffect(() => {
    document.title = "About | CSecure";
  }, []);
  return (
    <>
      <PageHero
        eyebrow="About CSecure"
        title="Appliances that earn"
        gold="their place at home."
        text="A small, carefully chosen range for Indian homes, sold and serviced by one team in Prayagraj."
        crumbs={[{ label: "About" }]}
      />
      <section className="section">
        <div className="wrap about-grid">
          <div className="about-copy reveal">
            <p>CSecure makes the appliances a home reaches for every day: a heater on a cold night, a cooktop for the morning chai, a kettle at the office, an iron before work.</p>
            <p>We keep the range small on purpose. Each product is chosen for safe operation, steady performance and controls anyone in the family can use.</p>
            <p>Because the same team sells and services every product, help doesn't stop at the sale. Questions, repairs and warranty claims all come back to us.</p>
            <div className="hero-ctas">
              <Link to="/products" className="btn btn-gold">View the Range <ArrowRight /></Link>
            </div>
          </div>
          <div className="about-img reveal">
            <img src={`${IMG}4-1.webp`} alt="CSecure appliances being checked" loading="lazy" />
          </div>
        </div>
      </section>
      <ServicePillars />
      <div style={{ height: 96 }} />
      <BrandRow />
    </>
  );
}
