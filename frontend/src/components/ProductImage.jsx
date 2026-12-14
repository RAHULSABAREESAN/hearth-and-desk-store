import { useState } from "react";

const HUES = [162, 200, 28, 340, 260, 90];
// Shows the product photo; falls back to a tinted tile with the product's initials.
export default function ProductImage({ product, large }) {
  const [broken, setBroken] = useState(false);
  const hue = HUES[product.id % HUES.length];
  if (product.image_url && !broken) {
    return <img className={`pimg ${large ? "lg" : ""}`} src={product.image_url} alt={product.name} loading="lazy" onError={() => setBroken(true)} />;
  }
  const initials = product.name.split(" ").slice(0, 2).map((w) => w[0]).join("");
  return (
    <div className={`pimg ph ${large ? "lg" : ""}`} style={{ background: `hsl(${hue} 30% 86%)`, color: `hsl(${hue} 45% 26%)` }} aria-label={product.name}>
      {initials}
    </div>
  );
}
