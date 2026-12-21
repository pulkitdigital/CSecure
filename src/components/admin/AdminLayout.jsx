import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getEnquiries } from "../../lib/api";
import { DATA_MODE, LOGO_URL } from "../../lib/config";
import "../../styles/admin.css";
import { ArrowUpRight } from "../Icons";

const TABS = [
  { to: "/admin", label: "Products", match: (p) => p === "/admin" || p.startsWith("/admin/products") },
  { to: "/admin/categories", label: "Categories", match: (p) => p.startsWith("/admin/categories") },
  { to: "/admin/enquiries", label: "Enquiries", match: (p) => p.startsWith("/admin/enquiries"), badge: true },
  { to: "/admin/import", label: "Import / Export", match: (p) => p.startsWith("/admin/import") },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [newCount, setNewCount] = useState(0);

  // Re-count unread enquiries on every admin page change.
  useEffect(() => {
    getEnquiries()
      .then((list) => setNewCount(list.filter((e) => e.status === "new").length))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    document.title = "Admin | CSecure";
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin">
      <div className="admin-top">
        <div className="wrap">
          <div className="admin-brand">
            <Link to="/admin" className="logo"><img src={LOGO_URL} alt="CSecure" /></Link>
            <b>ADMIN</b>
            {/* Only shown while the site is not live yet, as a warning that data stays in this browser. */}
            {DATA_MODE === "local" && (
              <span className="mode-badge local" title="Data is saved in this browser only. Add Firebase keys in .env to go live.">
                Local mode
              </span>
            )}
          </div>
          <div className="admin-actions">
            <a href="/" target="_blank" rel="noreferrer" className="a-btn sm">View site <ArrowUpRight /></a>
            <button className="a-btn sm" onClick={handleLogout}>Log out</button>
          </div>
        </div>
      </div>
      <nav className="admin-tabs" aria-label="Admin sections">
        <div className="wrap">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} className={() => (t.match(pathname) ? "active" : "")}>
              {t.label}
              {t.badge && newCount > 0 && <span className="count">{newCount}</span>}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="admin-main">
        <div className="wrap">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
