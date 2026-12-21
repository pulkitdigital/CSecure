import { useEffect, useMemo, useState } from "react";
import { deleteEnquiry, getEnquiries, setEnquiryStatus } from "../../lib/api";
import { REQUEST_TYPES } from "../../components/EnquiryForm";
import { formatDate } from "../../lib/utils";

const STATUS_LABEL = { new: "New", read: "Read", closed: "Closed" };

/** Turns "98765 43210" or "a@b.com" into a tel:/mailto: link. */
function contactLink(value) {
  if (/\S+@\S+\.\S+/.test(value)) return `mailto:${value}`;
  const digits = value.replace(/[^\d+]/g, "");
  return digits.length >= 8 ? `tel:${digits}` : "";
}

export default function AdminEnquiries() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    getEnquiries()
      .then(setItems)
      .catch(() => setError("Could not load enquiries."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((e) => {
      if (status !== "all" && (e.status || "new") !== status) return false;
      if (type && e.type !== type) return false;
      if (q && !`${e.name} ${e.contact} ${e.product} ${e.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, status, type, search]);

  const counts = useMemo(
    () => items.reduce((acc, e) => ({ ...acc, [e.status || "new"]: (acc[e.status || "new"] || 0) + 1 }), {}),
    [items]
  );

  const changeStatus = async (e, next) => {
    try {
      await setEnquiryStatus(e.id, next);
      setItems((list) => list.map((x) => (x.id === e.id ? { ...x, status: next } : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (e) => {
    if (!window.confirm(`Delete the enquiry from ${e.name}? This cannot be undone.`)) return;
    try {
      await deleteEnquiry(e.id);
      setItems((list) => list.filter((x) => x.id !== e.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Enquiries</h1>
          <p>Sales, service, warranty and dealer requests sent from the website's contact form.</p>
        </div>
      </div>

      <div className="a-stats">
        <div className="a-stat"><b>{items.length}</b><span>Total</span></div>
        <div className="a-stat"><b>{counts.new || 0}</b><span>New</span></div>
        <div className="a-stat"><b>{counts.read || 0}</b><span>Read</span></div>
        <div className="a-stat"><b>{counts.closed || 0}</b><span>Closed</span></div>
      </div>

      {error && <div className="a-alert" role="alert">{error}</div>}

      <div className="a-filters">
        <input type="search" placeholder="Search name, phone, product…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="closed">Closed</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by request type">
          <option value="">All request types</option>
          {REQUEST_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="page-loader"><span /></div>
      ) : filtered.length === 0 ? (
        <div className="a-panel a-empty">{items.length ? "No enquiries match these filters." : "No enquiries yet. They will appear here when someone submits the contact form."}</div>
      ) : (
        <div className="enq">
          {filtered.map((e) => {
            const st = e.status || "new";
            const link = contactLink(e.contact);
            return (
              <div key={e.id} className={`enq-item${st === "new" ? " is-new" : ""}`}>
                <div className="enq-top">
                  <div>
                    <h3>{e.name}</h3>
                    <div className="a-sub">
                      {link ? <a href={link} style={{ color: "var(--gold-2)" }}>{e.contact}</a> : e.contact} · {formatDate(e.createdAt)}
                    </div>
                  </div>
                  <span className={`pill ${st === "new" ? "new" : st === "read" ? "warn" : "draft"}`}>{STATUS_LABEL[st]}</span>
                </div>
                <div className="enq-meta">
                  {e.lookingFor && <span>{e.lookingFor}</span>}
                  {e.type && <span>{e.type}</span>}
                  {e.product && <span>{e.product}</span>}
                  {e.brand && <span>{e.brand}</span>}
                </div>
                {e.message && <p className="enq-msg">{e.message}</p>}
                <div className="enq-actions">
                  {link && <a className="a-btn sm" href={link}>{link.startsWith("tel:") ? "Call" : "Email"}</a>}
                  {st !== "read" && <button className="a-btn sm" onClick={() => changeStatus(e, "read")}>Mark read</button>}
                  {st !== "closed" && <button className="a-btn sm" onClick={() => changeStatus(e, "closed")}>Mark closed</button>}
                  {st !== "new" && <button className="a-btn sm" onClick={() => changeStatus(e, "new")}>Mark new</button>}
                  <button className="a-btn sm danger" onClick={() => remove(e)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
