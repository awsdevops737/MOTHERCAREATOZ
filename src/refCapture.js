// src/refCapture.js
// Influencer link format: https://www.mothercareatoz.in/?ref=PRIYA10
// (the ref value is the same as their coupon code)

const KEY = 'mc_ref';
const DAYS = 30;

// Call once at app start, e.g. in main.jsx:  import { captureRef } from './refCapture'; captureRef();
export function captureRef() {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      localStorage.setItem(
        KEY,
        JSON.stringify({ code: ref.trim().toUpperCase(), exp: Date.now() + DAYS * 864e5 })
      );
    }
  } catch {
    /* storage blocked: ignore */
  }
}

// Use at checkout to pre-fill the coupon field, then call /api/validate-coupon
export function getSavedRef() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { code, exp } = JSON.parse(raw);
    if (Date.now() > exp) {
      localStorage.removeItem(KEY);
      return null;
    }
    return code;
  } catch {
    return null;
  }
}

// Example at checkout:
//   const saved = getSavedRef();
//   if (saved) { setCouponInput(saved); applyCoupon(saved); }

