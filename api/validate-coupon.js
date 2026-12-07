// api/validate-coupon.js  (CommonJS version)
// Optional: lets the checkout preview an influencer code's discount.
// The real discount is always recalculated in create-orders.js.

const { createClient } = require('@supabase/supabase-js');
const { findInfluencerByCode } = require('./_lib/affiliate');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { code } = req.body || {};
    const influencer = await findInfluencerByCode(sb, code);

    if (!influencer) {
      return res.status(404).json({ valid: false, message: 'Invalid or expired code' });
    }

    // Never send commission_pct to the browser
    return res.status(200).json({
      valid: true,
      code: influencer.code,
      discount_pct: Number(influencer.discount_pct),
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ valid: false, message: 'Could not check code' });
  }
};

