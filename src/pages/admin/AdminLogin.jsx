import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { DATA_MODE, LOGO_URL } from "../../lib/config";
import "../../styles/admin.css";
import { ArrowRight } from "../../components/Icons";

export default function AdminLogin() {
  const { isAdmin, ready, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Admin login | CSecure";
  }, []);

  if (ready && isAdmin) return <Navigate to={location.state?.from || "/admin"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await login(email, password);
    setBusy(false);
    if (res.ok) navigate(location.state?.from || "/admin", { replace: true });
    else setError(res.error);
  };

  return (
    <div className="login">
      <div className="login-card">
        <img src={LOGO_URL} alt="CSecure" />
        <h1>Admin login</h1>
        <p>Manage products, categories and enquiries.</p>
        <form onSubmit={submit}>
          <div>
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <div className="pw">
              <input id="password" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)}>{show ? "Hide" : "Show"}</button>
            </div>
          </div>
          {error && <div className="a-alert" role="alert" style={{ margin: 0 }}>{error}</div>}
          <button type="submit" className="btn btn-gold" style={{ justifyContent: "center" }} disabled={busy}>
            {busy ? "Signing in…" : <>Sign in <ArrowRight /></>}
          </button>
          {DATA_MODE === "local" && (
            <p style={{ fontSize: 12, margin: 0 }}>Local mode: login details are in the project's .env file.</p>
          )}
        </form>
      </div>
    </div>
  );
}
