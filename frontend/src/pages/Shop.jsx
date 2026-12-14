import { useEffect, useState } from "react";
import { api } from "../api";
import ProductCard from "../components/ProductCard";

export default function Shop() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [state, setState] = useState("loading");

  useEffect(() => { api("/products/categories").then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => { setTerm(q); setPage(1); }, 300); // debounce search
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    setState("loading");
    const params = new URLSearchParams({ q: term, category, page, page_size: 12 });
    if (inStock) params.set("in_stock", "true");
    api(`/products?${params}`).then((d) => { setData(d); setState("ready"); }).catch(() => setState("error"));
  }, [term, category, inStock, page]);

  return (
    <>
      <section className="hero">
        <h1>Things for the kitchen, the desk and the corner of the room you actually sit in.</h1>
        <input type="search" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
      </section>
      <div className="filters">
        <div className="chips" role="group" aria-label="Categories">
          {["", ...cats].map((c) => (
            <button key={c || "all"} className={`chip ${category === c ? "on" : ""}`} onClick={() => { setCategory(c); setPage(1); }}>{c || "All"}</button>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => { setInStock(e.target.checked); setPage(1); }} /> In stock only</label>
      </div>
      {state === "error" && <p className="empty">Couldn’t load products. Make sure the API is running, then refresh.</p>}
      {state === "ready" && data.items.length === 0 && <p className="empty">No products match. Try a different search or category.</p>}
      <div className="grid">{data.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      {data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
