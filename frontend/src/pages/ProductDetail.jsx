import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, money } from "../api";
import Availability from "../components/Availability";
import ProductImage from "../components/ProductImage";
import { useAddToCart } from "../components/ProductCard";

export default function ProductDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [err, setErr] = useState("");
  const [qty, setQty] = useState(1);
  const add = useAddToCart();

  useEffect(() => { api(`/products/${id}`).then(setP).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p className="empty">{err} <Link to="/">Back to the shop</Link></p>;
  if (!p) return <p className="empty">Loading…</p>;
  return (
    <div className="detail">
      <ProductImage product={p} large />
      <div>
        <Link to="/" className="back">All products</Link>
        <p className="cat">{p.category}</p>
        <h1>{p.name}</h1>
        <p className="price">{money(p.price)}</p>
        <Availability stock={p.stock} />
        <p className="long">{p.description || "No description yet."}</p>
        {p.stock > 0 && (
          <div className="qty-row">
            <Qty value={qty} max={p.stock} onChange={setQty} />
            <button className="btn" onClick={() => add(p, qty)}>Add to cart</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Qty({ value, max = 99, onChange, disabled }) {
  return (
    <div className="qty">
      <button aria-label="Decrease quantity" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <span aria-live="polite">{value}</span>
      <button aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
