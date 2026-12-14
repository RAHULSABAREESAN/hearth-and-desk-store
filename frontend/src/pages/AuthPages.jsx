import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context";

function AuthForm({ mode }) {
  const { login, register } = useApp();
  const nav = useNavigate();
  const from = useLocation().state?.from || "/";
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const u = isLogin ? await login({ email: f.email, password: f.password }) : await register(f);
      nav(from === "/" && u.role === "admin" ? "/admin" : from, { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="panel form narrow" onSubmit={submit}>
      <h1>{isLogin ? "Log in" : "Create your account"}</h1>
      {!isLogin && <label>Name<input required minLength={2} value={f.name} onChange={set("name")} autoComplete="name" /></label>}
      <label>Email<input required type="email" value={f.email} onChange={set("email")} autoComplete="email" /></label>
      <label>Password<input required type="password" minLength={isLogin ? 1 : 8} value={f.password} onChange={set("password")} autoComplete={isLogin ? "current-password" : "new-password"} />
        {!isLogin && <small className="muted">At least 8 characters.</small>}
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn wide" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
      <p className="muted">{isLogin ? <>New here? <Link to="/register" state={{ from }}>Create an account</Link></> : <>Already registered? <Link to="/login" state={{ from }}>Log in</Link></>}</p>
    </form>
  );
}
export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
