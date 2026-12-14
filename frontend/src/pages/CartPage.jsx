import { Link, useNavigate } from "react-router-dom";
import { money } from "../api";
import ProductImage from "../components/ProductImage";
import { useApp } from "../context";
import { Qty } from "./ProductDetail";

export function Summary({ cart }) {
  return (
    <dl className="summary">
      <div><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
      <div><dt>Shipping</dt><dd>{cart.shipping ? money(cart.shipping) : "Free"}</dd></div>
      <div className="total"><dt>Total</dt><dd>{money(cart.total)}</dd></div>
    </dl>
  );
}

export default function CartPage() {
  const { cart, setQty, removeItem, notify } = useApp();
  const nav = useNavigate();
  const run = (fn) => fn().catch((e) => notify(e.message, "error"));

  if (cart.items.length === 0) return <p className="empty">Your cart is empty. <Link to="/">Find something to add</Link></p>;
  return (
    <>
      <h1>Your cart</h1>
      <div className="cart">
        <ul className="lines">
          {cart.items.map((it) => (
            <li key={it.id} className="line">
              <ProductImage product={it.product} />
              <div className="line-info">
                <Link to={`/product/${it.product.id}`}>{it.product.name}</Link>
                <span className="muted">{money(it.product.price)} each</span>
                <button className="link danger" onClick={() => run(() => removeItem(it.id))}>Remove</button>
              </div>
              <Qty value={it.quantity} max={it.product.stock} onChange={(n) => run(() => setQty(it.id, n))} />
              <strong className="line-total">{money(it.line_total)}</strong>
            </li>
          ))}
        </ul>
        <aside className="panel">
          <h2>Order summary</h2>
          <Summary cart={cart} />
          <button className="btn wide" onClick={() => nav("/checkout")}>Go to checkout</button>
        </aside>
      </div>
    </>
  );
}
