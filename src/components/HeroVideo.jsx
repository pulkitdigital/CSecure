import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "./Icons";

const IMG = "https://oceanic-blueviolet-salamander-86.hostingersite.com/wp-content/uploads/2026/12/";

// Put a real clip in public/ (e.g. public/hero.mp4) and set its path here.
// While it is empty, the studio photos below play as a slow cinematic loop.
const VIDEO_SRC = "";

const SCENES = [
  { img: "csecure-studio-cooktop.jpg" },
  { img: "csecure-studio-heater.jpg" },
  { img: "csecure-studio-kettles.jpg" },
  { img: "csecure-studio-iron.jpg" },
];
const DELAY = 6000;

export default function HeroVideo({ stats }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (VIDEO_SRC || !playing) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % SCENES.length), DELAY);
    return () => clearTimeout(t);
  }, [index, playing]);

  return (
    <section className="hero-vid">
      {VIDEO_SRC ? (
        <video className="hv-media" src={VIDEO_SRC} poster={IMG + SCENES[0].img} autoPlay muted loop playsInline />
      ) : (
        <div className="hv-media hv-kb" aria-hidden="true">
          {SCENES.map((s, i) => (
            <img key={s.img} src={IMG + s.img} alt="" className={i === index ? "on" : ""} style={{ "--d": `${DELAY + 1200}ms` }} />
          ))}
        </div>
      )}
      <div className="hv-shade" />

      <div className="wrap hv-inner">
        <span className="eyebrow">CSecure by MKAYY</span>
        <h1>Everyday appliances,<br /><span className="gold-text">done right.</span></h1>
        <p className="lead">Room heaters, induction cooktops, kettles and irons. Sold and serviced by one team in Prayagraj.</p>
        <div className="hero-ctas">
          <Link to="/products" className="btn btn-gold">Explore Products <ArrowRight /></Link>
          <Link to="/contact?type=dealer" className="btn btn-ghost">Become a Dealer</Link>
        </div>
        {stats}
      </div>

    </section>
  );
}
