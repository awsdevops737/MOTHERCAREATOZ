import { BIZ } from "./Policies";

const MESSAGES = [
  "🚚 Free delivery on orders above ₹499",
  "↩️ Easy returns within 7 days",
  "🎁 Use code WELCOME10 on your first order",
  "🔒 Secure payments",
];

const NAV = [
  ["home", "Home"],
  ["catalog", "Shop"],
  ["best", "Best sellers"],
  ["offers", "Offers"],
  ["contact", "Contact"],
];

export default function Header({ page, go, cartCount, cartTotal = 0, user, onSignIn, onLogout }) {
  const track = () => (user ? go("account") : onSignIn());
  return (
    <header className="site-header">
      <div className="topbar">
        <span className="topbar-contact">📞 <a href={`tel:${String(BIZ.phone).replace(/\s/g, "")}`}>{BIZ.phone}</a></span>
        <div className="ticker" aria-label="Store announcements">
          <div className="ticker-track">
            {[...MESSAGES, ...MESSAGES].map((m, i) => <span key={i} aria-hidden={i >= MESSAGES.length}>{m}</span>)}
          </div>
        </div>
        <span className="topbar-contact">✉️ <a href={`mailto:${BIZ.email}`}>{BIZ.email}</a></span>
      </div>

      <div className="header">
        <button className="brand" onClick={() => go("home")} aria-label="MotherCare home">
          🍼 MotherCare
        </button>

        <nav className="nav" aria-label="Main">
          {NAV.map(([key, label]) => (
            <button key={key} className={"nav-link" + (page === key ? " active" : "")} onClick={() => go(key)}>
              {label}
            </button>
          ))}
          <button className={"nav-link" + (page === "account" ? " active" : "")} onClick={track}>
            Track your order
          </button>
        </nav>

        <div className="actions">
          {user ? (
            <>
              <button className="nav-link" onClick={() => go("account")}>Hi, {String(user.name || "there").split(" ")[0]}</button>
              <button className="nav-link" onClick={onLogout}>Sign out</button>
            </>
          ) : (
            <button className="nav-link strong" onClick={onSignIn}>Sign in</button>
          )}
          <button className="cart-btn" onClick={() => go("cart")} aria-label={`Cart, ${cartCount} items`}>
            🛒 <span className="cart-total">₹{Number(cartTotal).toLocaleString("en-IN")}</span>
            {cartCount > 0 && <span className="count">{cartCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
