export default function Availability({ stock }) {
  if (stock <= 0) return <span className="avail out">Out of stock</span>;
  if (stock <= 5) return <span className="avail low">Only {stock} left</span>;
  return <span className="avail in">In stock</span>;
}
