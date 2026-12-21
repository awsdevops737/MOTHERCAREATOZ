// api/_lib/affiliate.js  (CommonJS version)
// The underscore folder keeps Vercel from deploying this as its own endpoint.
// It receives your existing Supabase client (`sb`), so no extra env vars are needed.

function normalizeCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 30);
}

async function findInfluencerByCode(sb, code) {
  const c = normalizeCode(code);
  if (!c) return null;

  const { data, error } = await sb
    .from('influencers')
    .select('id, code, discount_pct, commission_pct')
    .eq('code', c)
    .eq('active', true)
    .maybeSingle();

  if (error) {
    console.error('findInfluencerByCode error', error);
    return null;
  }
  return data || null;
}

// Discount is rounded to whole rupees (same as your existing coupons).
// Commission is calculated on the amount AFTER discount, excluding delivery,
// rounded to 2 decimals.
function calcAffiliate(subtotal, influencer) {
  if (!influencer) return { discount: 0, commission: 0 };

  const discount = Math.round((subtotal * Number(influencer.discount_pct)) / 100);
  const after = subtotal - discount;
  const commission = Math.round(after * Number(influencer.commission_pct)) / 100;

  return { discount, commission };
}

module.exports = { normalizeCode, findInfluencerByCode, calcAffiliate };

