import { useState } from "react";
import { formatPrice } from "../data";

const RETURN_DAYS = 7;
const REASONS = ["Damaged or defective", "Wrong item received", "Not as described", "Size or fit issue", "No longer needed", "Other"];

// Works out what the customer should see for the return of one order.
function returnInfo(o) {
  if (o.returnStatus) return { state: o.returnStatus };
  if (o.status !== "Delivered" || !o.deliveredAt) return null;
  const left = RETURN_DAYS * 86400000 - (Date.now() - new Date(o.deliveredAt).getTime());
  if (left > 0) return { state: "open", daysLeft: Math.ceil(left / 86400000) };
  return { state: "closed" };
}

function ReturnBox({ order, info, onReturn }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!reason) return setErr("Please choose a reason.");
    setBusy(true);
    setErr("");
    try {
      await onReturn(order.uuid, reason, note);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };

  if (info.state === "Requested") return <p className="notice">Return requested. We will review it and update you here.</p>;
  if (info.state === "Approved") return <p className="notice">Return approved{order.refundStatus ? ` · Refund: ${order.refundStatus}` : ". Your refund will be processed soon."}</p>;
  if (info.state === "Rejected") return <p className="notice">Your return request could not be accepted. Please contact us for help.</p>;
  if (info.state === "closed") return <p className="muted small">Return window closed ({RETURN_DAYS} days after delivery).</p>;

  return (
    <div>
      {!open ? (
        <button className="btn ghost" onClick={() => setOpen(true)}>
          Return items <span className="muted small">({info.daysLeft} day{info.daysLeft === 1 ? "" : "s"} left)</span>
        </button>
      ) : (
        <div className="panel">
          <p><strong>Return this order</strong></p>
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="">Select a reason</option>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea placeholder="Add details (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} style={{ display: "block", width: "100%", marginTop: 8 }} />
          {err && <p className="error">{err}</p>}
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn primary" disabled={busy} onClick={submit}>{busy ? "Sending…" : "Submit return request"}</button>
            <button className="btn ghost" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Account({ user, orders, onReturn }) {
  return (
    <section>
      <h1>My account</h1>
      <div className="panel">
        <p><strong>{user.name}</strong></p>
        <p className="muted">{user.email} · {user.role === "admin" ? "Admin account" : "Customer account"}</p>
      </div>
      <h2>Order history</h2>
      {orders.length === 0 ? (
        <p className="notice">No orders yet. Your orders will appear here after checkout.</p>
      ) : (
        orders.map((o) => {
          const info = returnInfo(o);
          return (
            <div className="panel" key={o.id}>
              <p><strong>{o.id}</strong> · {o.date}</p>
              <p className="muted small">{o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}</p>
              <p>{formatPrice(o.totals.total)} · {o.status} · Payment: {o.paymentStatus}</p>
              {o.awb && <p className="small">Track your parcel: <a href={`https://shiprocket.co/tracking/${o.awb}`} target="_blank" rel="noreferrer">{o.courier} · {o.awb}</a></p>}
              {info && <ReturnBox order={o} info={info} onReturn={onReturn} />}
            </div>
          );
        })
      )}
    </section>
  );
}
