import { useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "../api";
import { useApp } from "../context";
import { Summary } from "./CartPage";

export default function Checkout() {
  const { user, cart, loadCart, notify } = useApp();
  const [f, setF] = useState({ customer_name: user.name, customer_email: user.email, phone: "", address: "", city: "", postal_code: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (order) {
    return (
      <div className="panel confirm">
        <h1>Order #{order.id} is placed</h1>
        <p>Your order is saved under {order.customer_email}. You can follow its progress any time.</p>
        <ul className="plain">
          {order.items.map((i) => <li key={i.id}>{i.quantity} × {i.name} <span>{money(i.price * i.quantity)}</span></li>)}
        </ul>
        <p><strong>Total paid on delivery: {money(order.total)}</strong></p>
        <p className="muted">Delivering to {order.address}, {order.city} {order.postal_code}</p>
        <Link to="/orders" className="btn">Track my order</Link>
      </div>
    );
  }
  if (cart.items.length === 0) return <p className="empty">Your cart is empty. <Link to="/">Back to the shop</Link></p>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const o = await api("/orders", { method: "POST", body: f });
      await loadCart();
      setOrder(o);
      notify("Order placed.");
    } catch (err) {
      setError(err.message);
      loadCart().catch(() => {}); // stock may have changed
    } finally { setBusy(false); }
  };

  return (
    <>
      <h1>Checkout</h1>
      <div className="cart">
        <form className="panel form" onSubmit={submit}>
          <h2>Delivery details</h2>
          <label>Full name<input required minLength={2} value={f.customer_name} onChange={set("customer_name")} /></label>
          <label>Email<input required type="email" value={f.customer_email} onChange={set("customer_email")} /></label>
          <label>Phone<input required inputMode="tel" pattern="[0-9+\-\s]{7,20}" title="7–20 digits, may include + and -" value={f.phone} onChange={set("phone")} /></label>
          <label>Address<input required minLength={5} value={f.address} onChange={set("address")} /></label>
          <div className="two">
            <label>City<input required minLength={2} value={f.city} onChange={set("city")} /></label>
            <label>Postal code<input required pattern="[A-Za-z0-9\- ]{3,12}" value={f.postal_code} onChange={set("postal_code")} /></label>
          </div>
          <p className="muted">Payment is collected on delivery.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn wide" disabled={busy}>{busy ? "Placing order…" : `Place order · ${money(cart.total)}`}</button>
        </form>
        <aside className="panel">
          <h2>Your items</h2>
          <ul className="plain">{cart.items.map((i) => <li key={i.id}>{i.quantity} × {i.product.name} <span>{money(i.line_total)}</span></li>)}</ul>
          <Summary cart={cart} />
        </aside>
      </div>
    </>
  );
}
