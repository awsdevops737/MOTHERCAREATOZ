const Razorpay = require('razorpay');
const { createClient } = require('@supabase/supabase-js');
const { findInfluencerByCode, calcAffiliate } = require('./_lib/affiliate');

const FREE_ABOVE = 499, FEE = 49;

const handler = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return res.status(401).json({ error: 'Please sign in first' });

  const { cart, coupon, address } = req.body || {};
  const ids = Object.keys(cart || {});
  if (!ids.length || !address) return res.status(400).json({ error: 'Cart or address missing' });

  const { data: prods } = await sb.from('products').select('*').in('id', ids).eq('active', true);
  const items = [];
  for (const id of ids) {
    const p = (prods || []).find((x) => x.id === id);
    const qty = Math.floor(Number(cart[id]));
    if (!p || qty < 1) return res.status(400).json({ error: 'Invalid item in cart' });
    if (qty > p.stock) return res.status(400).json({ error: `Only ${p.stock} left of ${p.name}` });
    items.push({ id, name: p.name, price: p.price, qty });
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  // --- Discount: influencer code first, otherwise your normal coupons table ---
  const code = String(coupon || '').trim().toUpperCase();
  const influencer = code ? await findInfluencerByCode(sb, code) : null;

  let discount = 0;
  let commission = 0;
  let appliedCode = null;

  if (influencer) {
    ({ discount, commission } = calcAffiliate(subtotal, influencer));
    appliedCode = influencer.code;
  } else if (code) {
    const { data: cp } = await sb.from('coupons').select('*').eq('code', code).eq('active', true).maybeSingle();
    const o = cp && { type: cp.type, value: cp.value, min: cp.min_order };
    discount = o && subtotal >= (o.min || 0) ? (o.type === 'percent' ? Math.round(subtotal * o.value / 100) : o.value) : 0;
    if (discount) appliedCode = code;
  }

  // A code was sent but nothing applied: tell the customer instead of
  // silently charging full price after the cart showed a discount.
  if (code && !appliedCode) {
    return res.status(400).json({ error: 'This coupon is not valid for your order' });
  }

  // Never let a discount push the order below zero.
  discount = Math.min(discount, subtotal);

  const after = subtotal - discount;
  const delivery = after >= FREE_ABOVE ? 0 : FEE;
  const total = after + delivery;

  const rz = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  try {
    const rzOrder = await rz.orders.create({ amount: total * 100, currency: 'INR', receipt: user.id.slice(0, 8) + Date.now() });

    // Commission data no longer goes on `orders` (customers can read their own
    // orders). It is stored in the locked order_commissions table instead.
    const { data: order, error } = await sb.from('orders').insert({
      user_id: user.id, items, subtotal, discount, delivery, total, address,
      coupon: appliedCode, razorpay_order_id: rzOrder.id,
    }).select().single();
    if (error) throw error;

    // Affiliate tracking (stays 'pending' until approve_due_commissions() runs).
    if (influencer) {
      const { error: cErr } = await sb.from('order_commissions').insert({
        order_id: order.id,
        influencer_id: influencer.id,
        commission_amount: commission,
        status: 'pending',
      });
      if (cErr) {
        // Do not keep an order whose commission could not be recorded.
        await sb.from('orders').delete().eq('id', order.id);
        throw cErr;
      }
    }

    res.json({ razorpayOrderId: rzOrder.id, amount: rzOrder.amount, keyId: process.env.RAZORPAY_KEY_ID, orderId: order.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not start payment' });
  }
};

// Always answer with JSON, even when something is misconfigured or crashes.
const NEED = ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'];
module.exports = async (req, res) => {
  const missing = NEED.filter((k) => !process.env[k]);
  if (missing.length) return res.status(500).json({ error: 'Server setup incomplete: add ' + missing.join(', ') + ' in Vercel Environment Variables, then redeploy.' });
  try { await handler(req, res); }
  catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Payment server error. Please try again.' }); }
};
