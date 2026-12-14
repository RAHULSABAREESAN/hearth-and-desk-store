import { useCallback, useEffect, useState } from "react";
import { api, money } from "../api";
import Availability from "../components/Availability";
import { useApp } from "../context";
import { STEPS, Tracker, when } from "./Orders";

const BLANK = { name: "", description: "", price: "", stock: "", category: "", image_url: "" };

function ProductForm({ initial, onSaved, onCancel }) {
  const { notify } = useApp();
  const [f, setF] = useState(initial);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const body = { ...f, price: Number(f.price), stock: Number(f.stock) };
    try {
      await api(f.id ? `/products/${f.id}` : "/products", { method: f.id ? "PUT" : "POST", body });
      notify(f.id ? "Product updated." : "Product added.");
      onSaved();
    } catch (err) { setError(err.message); }
  };
  return (
    <form className="panel form" onSubmit={submit}>
      <h2>{f.id ? "Edit product" : "Add product"}</h2>
      <label>Name<input required value={f.name} onChange={set("name")} /></label>
      <label>Description<textarea rows={3} value={f.description} onChange={set("description")} /></label>
      <div className="two">
        <label>Price<input required type="number" min="0" step="0.01" value={f.price} onChange={set("price")} /></label>
        <label>Stock<input required type="number" min="0" step="1" value={f.stock} onChange={set("stock")} /></label>
      </div>
      <label>Category<input required value={f.category} onChange={set("category")} /></label>
      <label>Image URL <small className="muted">(optional)</small><input type="url" value={f.image_url} onChange={set("image_url")} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button className="btn">Save product</button><button type="button" className="btn ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function Products() {
  const { notify } = useApp();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => api("/products?page_size=60").then((d) => setItems(d.items)).catch((e) => notify(e.message, "error")), [notify]);
  useEffect(() => { load(); }, [load]);

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”? Past orders keep their record of it.`)) return;
    try { await api(`/products/${p.id}`, { method: "DELETE" }); notify("Product deleted."); load(); }
    catch (e) { notify(e.message, "error"); }
  };

  if (editing) return <ProductForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  return (
    <>
      <button className="btn" onClick={() => setEditing(BLANK)}>Add product</button>
      <div className="scroll">
        <table>
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.category}</td><td>{money(p.price)}</td>
                <td>{p.stock} <Availability stock={p.stock} /></td>
                <td className="actions">
                  <button className="link" onClick={() => setEditing({ ...p, price: String(p.price), stock: String(p.stock) })}>Edit</button>
                  <button className="link danger" onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function OrdersAdmin() {
  const { notify } = useApp();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const load = useCallback(() => api(`/orders/admin/all?status=${filter}`).then(setOrders).catch((e) => notify(e.message, "error")), [filter, notify]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (o, status) => {
    try { await api(`/orders/${o.id}/status`, { method: "PATCH", body: { status } }); notify(`Order #${o.id} marked ${status}.`); load(); }
    catch (e) { notify(e.message, "error"); load(); }
  };
  return (
    <>
      <label className="check">Show <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">all orders</option>{[...STEPS, "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
      </select></label>
      {orders.length === 0 && <p className="empty">No orders here yet.</p>}
      {orders.map((o) => (
        <article key={o.id} className="panel order">
          <header>
            <strong>Order #{o.id}</strong><span className="muted">{when(o.created_at)}</span><strong>{money(o.total)}</strong>
            <select aria-label={`Status for order ${o.id}`} value={o.status} disabled={o.status === "cancelled"} onChange={(e) => setStatus(o, e.target.value)}>
              {[...STEPS, "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </header>
          <Tracker status={o.status} />
          <p><strong>{o.customer_name}</strong> · {o.customer_email} · {o.phone}</p>
          <p className="muted">{o.address}, {o.city} {o.postal_code}</p>
          <ul className="plain">{o.items.map((i) => <li key={i.id}>{i.quantity} × {i.name} <span>{money(i.price * i.quantity)}</span></li>)}</ul>
        </article>
      ))}
    </>
  );
}

export default function Admin() {
  const [tab, setTab] = useState("products");
  return (
    <>
      <h1>Admin</h1>
      <div className="chips" role="tablist">
        {[["products", "Products"], ["orders", "Orders"]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === "products" ? <Products /> : <OrdersAdmin />}
    </>
  );
}
