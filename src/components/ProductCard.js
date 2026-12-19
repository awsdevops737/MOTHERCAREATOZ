import { formatPrice } from "../data";
import Photo from "./Photo";

export const productUrl = (id) => `/product/${encodeURIComponent(id)}`;

// Normal click opens the product page inside the app; ctrl/cmd-click or middle-click opens a new tab.
export function openProductLink(e, id) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
  e.preventDefault();
  window.history.pushState({}, "", productUrl(id));
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export default function ProductCard({ p, rank, onAdd }) {
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const out = p.stock <= 0;
  const link = { href: productUrl(p.id), onClick: (e) => openProductLink(e, p.id) };
  return (
    <article className="card">
      {off > 0 && <span className="badge off">{off}% OFF</span>}
      {rank && <span className="badge rank">#{rank}</span>}
      <a className="thumb" {...link} aria-label={`View ${p.name}`}>
        <Photo src={p.image} alt={p.name} fallback={<span className="ph" aria-hidden="true">{p.emoji}</span>} />
      </a>
      <div className="card-body">
        {p.brand && <p className="brand-line">{p.brand}</p>}
        {(p.age || p.category) && <p className="card-tags">{p.age && <span>{p.age}</span>}{p.category && <span>{p.category}</span>}</p>}
        <h3><a className="plain" {...link}>{p.name}</a></h3>
        <p className="rating">★ {p.rating} <span className="muted">({p.sold} sold)</span></p>
        <p className="price">{formatPrice(p.price)}{p.mrp > p.price && <s>{formatPrice(p.mrp)}</s>}</p>
        {!out && p.stock <= 5 && <p className="low">Only {p.stock} left</p>}
        <div className="card-actions">
          <button className="btn primary" disabled={out} onClick={() => onAdd(p)}>{out ? "Out of stock" : "Add to cart"}</button>
          <a className="btn whatsapp" href={`https://wa.me/917207560510?text=${encodeURIComponent(`Hi MotherCare, I want to order: ${p.name}`)}`} target="_blank" rel="noreferrer" aria-label={`Order ${p.name} on WhatsApp`}>WhatsApp</a>
        </div>
      </div>
    </article>
  );
}
