import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "../api";

export const STEPS = ["pending", "processing", "shipped", "delivered"];
export const when = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function Tracker({ status }) {
  if (status === "cancelled") return <p className="status cancelled">Cancelled</p>;
  const at = STEPS.indexOf(status);
  return (
    <ol className="track" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => <li key={s} className={i <= at ? "done" : ""}>{s[0].toUpperCase() + s.slice(1)}</li>)}
    </ol>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/orders").then(setOrders).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="empty">{err}</p>;
  if (!orders) return <p className="empty">Loading…</p>;
  if (orders.length === 0) return <p className="empty">You haven’t placed any orders yet. <Link to="/">Start shopping</Link></p>;
  return (
    <>
      <h1>My orders</h1>
      {orders.map((o) => (
        <article key={o.id} className="panel order">
          <header><strong>Order #{o.id}</strong><span className="muted">{when(o.created_at)}</span><strong>{money(o.total)}</strong></header>
          <Tracker status={o.status} />
          <ul className="plain">{o.items.map((i) => <li key={i.id}>{i.quantity} × {i.name} <span>{money(i.price * i.quantity)}</span></li>)}</ul>
          <p className="muted">{o.address}, {o.city} {o.postal_code}</p>
        </article>
      ))}
    </>
  );
}
