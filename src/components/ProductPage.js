import { useEffect, useState } from "react";
import { formatPrice } from "../data";
import { defaultDetails } from "../productDetails";
import Photo from "./Photo";
import ProductCard from "./ProductCard";

const asList = (v) =>
  Array.isArray(v) ? v.filter(Boolean) : typeof v === "string" ? v.split("\n").map((s) => s.trim()).filter(Boolean) : [];
const asAttrs = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

export default function ProductPage({ product: p, products, loaded, onAdd, onBuyNow, onCategory, go }) {
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setImg(0);
    setQty(1);
    window.scrollTo({ top: 0 });
  }, [p?.id]);

  useEffect(() => {
    if (!p) return undefined;
    const before = document.title;
    document.title = `${p.name} | MotherCare`;
    return () => { document.title = before; };
  }, [p]);

  if (!p) {
    return loaded ? (
      <div className="notice">
        <p>We could not find this product.</p>
        <button className="btn primary" onClick={() => go("catalog")}>Back to shop</button>
      </div>
    ) : <p className="notice">Loading product…</p>;
  }

  const base = defaultDetails(p);
  const bullets = asList(p.bullets).length ? asList(p.bullets) : base.bullets;
  const description = p.description || base.description;
  const attributes = { ...base.attributes, ...asAttrs(p.attributes) };
  const images = [p.image, ...asList(p.images)].filter(Boolean);
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const out = p.stock <= 0;
  const maxQty = Math.max(1, Math.min(p.stock, 10));
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);

  return (
    <article className="pdp">
      <nav className="crumbs" aria-label="Breadcrumb">
        <button className="link" onClick={() => go("home")}>Home</button> ›{" "}
        <button className="link" onClick={() => onCategory(p.category)}>{p.category}</button> › <span className="muted">{p.name}</span>
      </nav>

      <div className="pdp-grid">
        <div className="pdp-gallery">
          <div className="pdp-main">
            <Photo key={images[img]} src={images[img]} alt={p.name} fallback={<span className="ph big" aria-hidden="true">{p.emoji}</span>} />
            {off > 0 && <span className="badge off">{off}% OFF</span>}
          </div>
          {images.length > 1 && (
            <div className="pdp-thumbs">
              {images.map((src, i) => (
                <button key={src} className={i === img ? "on" : ""} onClick={() => setImg(i)} aria-label={`Photo ${i + 1}`}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          {p.brand && <p className="brand-line">Brand: {p.brand}</p>}
          <h1>{p.name}</h1>
          <p className="rating">★ {p.rating} <span className="muted">· {p.sold} sold</span></p>
          <hr />
          <p className="pdp-price">
            {off > 0 && <span className="pdp-off">-{off}%</span>}
            <strong>{formatPrice(p.price)}</strong>
          </p>
          {p.mrp > p.price && <p className="muted">M.R.P.: <s>{formatPrice(p.mrp)}</s> · You save {formatPrice(p.mrp - p.price)}</p>}
          <hr />
          <h2>About this item</h2>
          <ul className="bullets">{bullets.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>

        <aside className="buybox" aria-label="Buy this item">
          <p className="pdp-price"><strong>{formatPrice(p.price)}</strong></p>
          <p className={out ? "error" : p.stock <= 5 ? "low" : "green"}>
            {out ? "Out of stock" : p.stock <= 5 ? `Only ${p.stock} left in stock` : "In stock"}
          </p>
          <ul className="perks">
            <li>🚚 Free delivery on orders above ₹499</li>
            <li>↩️ Easy returns within 7 days of delivery</li>
            <li>🔒 Secure payment</li>
          </ul>
          {!out && (
            <label>Quantity
              <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <button className="btn primary block" disabled={out} onClick={() => onAdd(p, qty)}>Add to cart</button>
          <button className="btn buy block" disabled={out} onClick={() => onBuyNow(p, qty)}>Buy now</button>
        </aside>
      </div>

      <section className="pdp-section">
        <h2>Product description</h2>
        <p>{description}</p>
      </section>

      <section className="pdp-section">
        <h2>Product details</h2>
        <table className="attrs">
          <tbody>
            {Object.entries(attributes).map(([k, v]) => (
              <tr key={k}><th scope="row">{k}</th><td>{String(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      {related.length > 0 && (
        <section className="pdp-section">
          <h2>More in {p.category}</h2>
          <div className="grid">{related.map((x) => <ProductCard key={x.id} p={x} onAdd={(item) => onAdd(item, 1)} />)}</div>
        </section>
      )}
    </article>
  );
}
