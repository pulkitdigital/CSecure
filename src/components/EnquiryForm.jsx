import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { addEnquiry, getProduct, getProducts } from "../lib/api";
import { CONTACT } from "../lib/config";
import { enquiryMailUrl, sendEnquiryMail } from "../lib/mail";
import { Mail } from "./Icons";

export const REQUEST_TYPES = [
  "Product enquiry",
  "Service & repair",
  "Warranty claim",
  "Dealer enquiry",
  "Something else",
];

// "Are you looking for sales or service?" decides which request types are offered.
const LOOKING_FOR = {
  Sales: [REQUEST_TYPES[0], REQUEST_TYPES[3], REQUEST_TYPES[4]],
  Service: [REQUEST_TYPES[1], REQUEST_TYPES[2], REQUEST_TYPES[4]],
};

// ?type=dealer / ?type=warranty / ?type=service pre-selects the request type.
const TYPE_PARAM = {
  sales: REQUEST_TYPES[0],
  service: REQUEST_TYPES[1],
  warranty: REQUEST_TYPES[2],
  dealer: REQUEST_TYPES[3],
};

const NOT_LISTED = "Not sure / not listed";
const EMPTY = { name: "", contact: "", lookingFor: "", type: REQUEST_TYPES[0], product: "", message: "" };

export default function EnquiryForm({ compact = false }) {
  const [params] = useSearchParams();
  const [values, setValues] = useState(EMPTY);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | fallback
  const [website, setWebsite] = useState(""); // hidden field: only bots fill it
  const [mailLink, setMailLink] = useState("");
  const [sentFor, setSentFor] = useState(null); // { name, lookingFor } of the last enquiry sent, for the thank-you card

  useEffect(() => {
    getProducts({ publishedOnly: true }).then(setProducts).catch(() => {});
  }, []);

  useEffect(() => {
    const type = TYPE_PARAM[params.get("type")];
    if (type) {
      const lookingFor = LOOKING_FOR.Service.includes(type) ? "Service" : "Sales";
      setValues((v) => ({ ...v, type, lookingFor }));
    }
    const slug = params.get("product");
    if (slug) {
      getProduct(slug)
        .then((p) => p && setValues((v) => ({ ...v, product: p.title })))
        .catch(() => {});
    }
  }, [params]);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const setLookingFor = (e) => {
    const lookingFor = e.target.value;
    const allowed = LOOKING_FOR[lookingFor] || REQUEST_TYPES;
    setValues((v) => ({ ...v, lookingFor, type: allowed.includes(v.type) ? v.type : allowed[0] }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    const enquiry = { ...values, product: values.product || NOT_LISTED };
    // Copy for the admin Enquiries list. The email is what reaches the team, so a failure here is only logged.
    addEnquiry({ ...enquiry, brand: "CSecure" }).catch((err) => console.error(err));
    try {
      await sendEnquiryMail(enquiry, website);
      setSentFor({ name: enquiry.name.trim().split(/\s+/)[0], lookingFor: enquiry.lookingFor });
      setStatus("sent");
      setValues({ ...EMPTY });
    } catch (err) {
      console.error(err);
      // The server could not send it: open the visitor's own mail app with everything filled in.
      const link = enquiryMailUrl(enquiry);
      setMailLink(link);
      setStatus("fallback");
      window.location.href = link;
    }
  };

  return (
    <div className="form-wrap reveal">
      <div className="info">
        <span className="eyebrow">Get in touch</span>
        {compact ? (
          <h2>Write to <span className="gold-text">us</span></h2>
        ) : (
          <h2>Sales enquiry or <span className="gold-text">service request</span></h2>
        )}
        <p>Tell us the product and what you need. Submit the form and our team will get back to you.</p>
        <div className="contact-line"><div className="ci"><Icon d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /></div><div><small>Support hours</small><span>{CONTACT.hours}</span></div></div>
        <div className="contact-line"><div className="ci"><Icon d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" /></div><div><small>Registered office</small><span>{CONTACT.address}</span></div></div>
      </div>
      <form onSubmit={submit}>
        <div><label htmlFor="name">Full name</label><input id="name" required autoComplete="name" placeholder="Your name" value={values.name} onChange={set("name")} /></div>
        <div><label htmlFor="contact">Phone number</label><input id="contact" type="tel" inputMode="tel" required autoComplete="tel" pattern="\+?[0-9 ]{10,15}" title="Enter a 10-digit mobile number" placeholder="+91 98765 43210" value={values.contact} onChange={set("contact")} /></div>
        <div><label htmlFor="lookingFor">Are you looking for sales or service?</label>
          <select id="lookingFor" required value={values.lookingFor} onChange={setLookingFor}>
            <option value="" disabled>Select one</option>
            {Object.keys(LOOKING_FOR).map((t) => <option key={t}>{t}</option>)}
          </select></div>
        <div><label htmlFor="type">I need help with</label>
          <select id="type" value={values.type} onChange={set("type")}>
            {(LOOKING_FOR[values.lookingFor] || REQUEST_TYPES).map((t) => <option key={t}>{t}</option>)}
          </select></div>
        <div className="full"><label htmlFor="product">Product</label>
          <select id="product" value={values.product} onChange={set("product")}>
            <option value="">{NOT_LISTED}</option>
            {products.map((p) => <option key={p.slug} value={p.title}>{p.title}</option>)}
          </select></div>
        <div className="full"><label htmlFor="msg">Message</label>
          <textarea id="msg" placeholder="For service, include the model and purchase date if you have them." value={values.message} onChange={set("message")} /></div>
        <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
        <div className="full">
          <button type="submit" className="btn btn-mail" style={{ width: "100%", justifyContent: "center" }} disabled={status === "sending"}>
            <Mail /> {status === "sending" ? "Submitting…" : "Submit Enquiry"}
          </button>
        </div>
        {status === "sent" && sentFor && (
          <div className="form-success" role="status">
            <div className="fs-tick" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <div>
              <strong>Thank you, {sentFor.name}. Your enquiry has reached us.</strong>
              <p>
                {sentFor.lookingFor === "Service"
                  ? "Our service team will call you on the number you gave to fix a time. Please keep the model and purchase bill handy."
                  : "Our sales team will call you on the number you gave with price, availability and your nearest dealer."}
              </p>
              <small>We call back {CONTACT.hours.replace(/^Mon/, "Monday").replace("Sat", "Saturday")}.</small>
            </div>
          </div>
        )}
        {status === "fallback" && (
          <div className="form-note form-error" role="alert" style={{ display: "block" }}>
            We couldn't submit this automatically, so your email app is opening with the details filled in. Press send there. If it didn't open, <a href={mailLink} style={{ textDecoration: "underline" }}>open the email</a>.
          </div>
        )}
      </form>
    </div>
  );
}

function Icon({ d }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );
}
