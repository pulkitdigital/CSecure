// Scrolling strip of brand promises shown under the home hero.
const ic = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

const POINTS = [
  {
    text: "1 Year Warranty",
    icon: <svg {...ic}><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></svg>,
  },
  {
    text: "After-sales Service",
    icon: <svg {...ic}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" /></svg>,
  },
  {
    text: "Genuine Spare Parts",
    icon: <svg {...ic}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg>,
  },
  {
    text: "Safety Built In",
    icon: <svg {...ic}><path d="M13 2L5 13h6l-1 9 8-11h-6z" /></svg>,
  },
  {
    text: "Dealer Network",
    icon: <svg {...ic}><path d="M3 9l9-6 9 6v11H3z" /><path d="M9 20v-6h6v6" /></svg>,
  },
  {
    text: "Made for Indian Homes",
    icon: <svg {...ic}><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>,
  },
];

export default function TrustMarquee() {
  // Two copies per half so the strip always fills wide screens; the track moves by exactly one half.
  const items = [...POINTS, ...POINTS, ...POINTS, ...POINTS];

  return (
    <div className="marquee" role="region" aria-label="Why CSecure">
      <div className="mq-track">
        {items.map((p, i) => (
          <span className="mq-item" key={i} aria-hidden={i >= POINTS.length}>
            <span className="mq-ic">{p.icon}</span>
            <span className="mq-name">{p.text}</span>
            <i className="mq-sep" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}
