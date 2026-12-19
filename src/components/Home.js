import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_EMOJI, OFFERS } from "../data";
import ProductCard from "./ProductCard";
import Photo from "./Photo";
import { currentSeason, SEASONS } from "../season";

/* ---------- Google reviews settings (edit these two/three values) ---------- */

// 1) Your Google review link: Google Business Profile > "Ask for reviews" > copy link.
const GOOGLE_REVIEW_LINK = "https://g.page/r/CR6J_mQKy6BvEBM/review";

// 2) OPTIONAL reviews widget (Elfsight, Trustindex, etc.).
//    Leave both empty to show only the "Review us on Google" button.
//    WIDGET_SCRIPT = the script URL from the provider's embed code
//    WIDGET_CLASS  = the class on the provider's <div> (for Elfsight it looks like "elfsight-app-xxxxxxxx")
const WIDGET_SCRIPT = "";
const WIDGET_CLASS = "";

function GoogleReviews() {
  useEffect(() => {
    if (!WIDGET_SCRIPT) return;
    if (document.querySelector(`script[src="${WIDGET_SCRIPT}"]`)) return; // load once
    const s = document.createElement("script");
    s.src = WIDGET_SCRIPT;
    s.async = true;
    document.body.appendChild(s);
  }, []);

const hasLink = GOOGLE_REVIEW_LINK && !GOOGLE_REVIEW_LINK.startsWith("PASTE_");
  if (!hasLink && !WIDGET_SCRIPT) return null; // nothing configured yet, show nothing

  return (
    <section>
      <h2>What our customers say</h2>
      {WIDGET_SCRIPT && WIDGET_CLASS && <div className={WIDGET_CLASS} />}
      {hasLink && (
        <div className="panel center">
          <p className="muted">Bought from us? Tell other parents what you think.</p>
          <a
            className="btn ghost"
            href={GOOGLE_REVIEW_LINK}
            target="_blank"
            rel="noreferrer"
          >
            ⭐ Review us on Google
          </a>
        </div>
      )}
    </section>
  );
}

// First slide follows the season (see src/season.js). Photos go in public/images/hero/ (see IMAGES.md).
const buildSlides = () => [
  { ...SEASONS[currentSeason()], to: { cat: SEASONS[currentSeason()].cat } },
  { cls: "essentials", kicker: "Newborn essentials", title: "Diapers, wipes and daily care", text: "Everything for the first months, delivered to your door.", cta: "Shop diapers", to: { cat: "Diapers" }, image: "/images/hero/essentials.jpg", alt: "Baby care essentials" },
  { cls: "offers", kicker: "Special offers", title: "Save more on every order", text: "Use WELCOME10, SAVE100 or DIAPER15 at checkout.", cta: "See offers", to: { page: "offers" }, image: "/images/hero/offers.jpg", alt: "Gift and offers" },
];

function HeroSlider({ go, onCategory }) {
  const slides = useMemo(buildSlides, []);
  const [i, setI] = useState(0);
  const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [playing, setPlaying] = useState(!reduce);

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [playing, slides.length]);

  const s = slides[i];
  const open = () => (s.to.cat ? onCategory(s.to.cat) : go(s.to.page));
  return (
    <section className={`hero-slider ${s.cls}`} aria-roledescription="carousel" aria-label="Featured collections">
      <div className="hero-text" key={i}>
        <span className="hero-kicker">{s.kicker}</span>
        <h1>{s.title}</h1>
        <p>{s.text}</p>
        <button className="btn primary" onClick={open}>{s.cta}</button>
      </div>
      <div className="hero-media">
        <Photo key={s.image} src={s.image} alt={s.alt} className="hero-photo" fallback={<div className="hero-scene" aria-hidden="true" />} />
      </div>
      <div className="hero-controls">
        <button onClick={() => setI((i + slides.length - 1) % slides.length)} aria-label="Previous slide">‹</button>
        {slides.map((x, n) => (
          <button key={x.cls} className={"dot" + (n === i ? " on" : "")} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} />
        ))}
        <button onClick={() => setI((i + 1) % slides.length)} aria-label="Next slide">›</button>
        <button onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"}>{playing ? "❚❚" : "▶"}</button>
      </div>
    </section>
  );
}

const TRUST = [
  ["↩️", "Easy Returns", "within 7 days"],
  ["🚚", "Free delivery", "on orders above ₹499"],
  ["🔒", "Secure payments", "UPI, cards, net banking"],
  ["💬", "Friendly support", "by phone and email"],
];

const slug = (c) => c.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

const AGES = [
  ["👶", "0–6 months", "Newborn care", "newborn"],
  ["🍼", "6–12 months", "Feeding & weaning", "feeding"],
  ["🧸", "1–3 years", "Toys & learning", "toy"],
  ["👕", "All ages", "Clothing & essentials", ""],
];

export default function Home({ products, go, onCategory, onAdd, onShopAge }) {
  const best = [...products].sort((a, b) => b.sold - a.sold).slice(0, 4);
  const fresh = [...products].slice(-4).reverse();
  return (
    <>
      <HeroSlider go={go} onCategory={onCategory} />

      <section className="trust-strip" aria-label="Our promises">
        {TRUST.map(([icon, title, sub]) => (
          <div key={title} className="trust-item">
            <span aria-hidden="true">{icon}</span>
            <div>
              <strong>{title}</strong>
              <small>{sub}</small>
            </div>
          </div>
        ))}
      </section>

      <section aria-label="Shop by age">
        <div className="section-title"><h2><mark>Shop by age</mark></h2></div>
        <div className="age-strip">
          {AGES.map(([icon, label, sub, term]) => (
            <button key={label} className="age-circle" onClick={() => (onShopAge ? onShopAge(term) : go("catalog"))}>
              <span className="age-icon" aria-hidden="true">{icon}</span>
              <strong>{label}</strong><small>{sub}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2><mark>Shop by category</mark></h2>
        </div>
        <div className="cat-grid">
          {CATEGORIES.map((c) => (
            <button key={c} className="cat" onClick={() => onCategory(c)}>
              <Photo src={`/images/categories/${slug(c)}.jpg`} alt="" className="cat-photo" fallback={<span className="cat-ph" aria-hidden="true">{CATEGORY_EMOJI[c]}</span>} />
              <span className="cat-label">{c} →</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2><mark>Best selling</mark></h2>
          <button className="link" onClick={() => go("best")}>View all</button>
        </div>
        <div className="grid">
          {best.map((p, i) => <ProductCard key={p.id} p={p} rank={i + 1} onAdd={onAdd} />)}
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2><mark>New arrivals</mark></h2>
          <button className="link" onClick={() => go("catalog")}>View all</button>
        </div>
        <div className="grid">
          {fresh.map((p) => <ProductCard key={p.id} p={p} onAdd={onAdd} />)}
        </div>
      </section>

      <section className="popular-banner">
        <div>
          <span className="hero-kicker">Parent favourite</span>
          <h2>Soft, gentle clothing parents love</h2>
          <p>Breathable cotton bodysuits, caps and socks for every season.</p>
          <button className="btn primary" onClick={() => onCategory("Clothing")}>Shop now</button>
        </div>
        <Photo src="/images/hero/banner.jpg" alt="" className="popular-photo" fallback={null} />
      </section>

      <section className="why-parents" aria-label="Why parents trust MotherCare">
        <div>
          <span className="hero-kicker">Loved by local parents</span>
          <h2>Why parents choose MotherCare</h2>
          <p className="why-rating">★★★★★ <strong>4.7 on Google</strong> · Real shop in Old Bowenpally, Secunderabad — wholesale &amp; retail, open every day 9 am–11:30 pm.</p>
          <ul className="why-list">
            <li>✅ Genuine baby essentials, checked before dispatch</li>
            <li>🚚 Free delivery above ₹499 · Easy 7-day returns</li>
            <li>💬 Order help on call &amp; WhatsApp: +91 72075 60510</li>
          </ul>
          <button className="btn primary" onClick={() => go("catalog")}>Start shopping</button>
        </div>
        <div className="why-card" aria-hidden="true"><span>🍼</span><span>🧷</span><span>👶</span><span>🧸</span></div>
      </section>

      <GoogleReviews />

      <section className="offer-strip">
        {OFFERS.map((o) => (
          <div key={o.code} className="offer-chip">
            <strong>{o.code}</strong>
            <span>{o.title}</span>
          </div>
        ))}
      </section>
    </>
  );
}
