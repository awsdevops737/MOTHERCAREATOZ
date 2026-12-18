const { createClient } = require('@supabase/supabase-js');

const RETURN_DAYS = 7;
const REASONS = ['Damaged or defective', 'Wrong item received', 'Not as described', 'Size or fit issue', 'No longer needed', 'Other'];

const handler = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return res.status(401).json({ error: 'Please sign in again.' });

  const { orderId, reason, note } = req.body || {};
  if (!REASONS.includes(reason)) return res.status(400).json({ error: 'Please choose a reason for the return.' });

  // only the customer's own order
  const { data: o } = await sb.from('orders').select('*').eq('id', orderId).eq('user_id', user.id).single();
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  if (o.return_status) return res.status(400).json({ error: 'A return has already been requested for this order.' });
  if (o.status !== 'Delivered') return res.status(400).json({ error: 'Returns can only be requested after the order is delivered.' });
  if (!o.delivered_at) return res.status(400).json({ error: 'Delivery date is not recorded yet. Please contact support.' });
  if (Date.now() > new Date(o.delivered_at).getTime() + RETURN_DAYS * 86400000) {
    return res.status(400).json({ error: `The ${RETURN_DAYS}-day return window for this order has closed.` });
  }

  const { data: updated, error } = await sb.from('orders').update({
    status: 'Return requested',
    return_status: 'Requested',
    return_reason: reason,
    return_note: String(note || '').slice(0, 300),
    return_requested_at: new Date().toISOString(),
  }).eq('id', o.id).eq('status', 'Delivered').is('return_status', null).select('id');
  if (error || !updated || !updated.length) return res.status(500).json({ error: 'Could not save your request. Please try again.' });
  res.json({ ok: true });
};

const NEED = ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY'];
module.exports = async (req, res) => {
  const missing = NEED.filter((k) => !process.env[k]);
  if (missing.length) return res.status(500).json({ error: 'Server setup incomplete: add ' + missing.join(', ') + ' in Vercel Environment Variables, then redeploy.' });
  try { await handler(req, res); }
  catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Server error. Please try again.' }); }
};
