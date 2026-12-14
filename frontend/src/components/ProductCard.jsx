import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context";
import { money } from "../api";
import Availability from "./Availability";
import ProductImage from "./ProductImage";

export function useAddToCart() {
  const { user, addToCart, notify } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  return async (product, qty = 1) => {
    if (!user) return nav("/login", { state: { from: loc.pathname } });
    try {
      await addToCart(product.id, qty);
      notify(`Added “${product.name}” to your cart.`);
    } catch (e) {
      notify(e.message, "error");
    }
  };
}

export default function ProductCard({ product }) {
  const add = useAddToCart();
  return (
    <article className="card">
      <Link to={`/product/${product.id}`} aria-label={product.name}><ProductImage product={product} /></Link>
      <div className="card-body">
        <p className="cat">{product.category}</p>
        <h3><Link to={`/product/${product.id}`}>{product.name}</Link></h3>
        <p className="desc">{product.description}</p>
        <div className="row">
          <strong>{money(product.price)}</strong>
          <Availability stock={product.stock} />
        </div>
        <button className="btn" disabled={product.stock <= 0} onClick={() => add(product)}>
          {product.stock <= 0 ? "Out of stock" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
