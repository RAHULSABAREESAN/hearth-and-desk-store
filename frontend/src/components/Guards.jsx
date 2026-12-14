import { Navigate, useLocation } from "react-router-dom";
import { useApp } from "../context";

export function RequireAuth({ children }) {
  const { user, ready } = useApp();
  const loc = useLocation();
  if (!ready) return <p className="empty">Loading…</p>;
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}

export function RequireAdmin({ children }) {
  const { user, ready } = useApp();
  if (!ready) return <p className="empty">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: "/admin" }} replace />;
  if (user.role !== "admin") return <p className="empty">You need an admin account to view this page.</p>;
  return children;
}
