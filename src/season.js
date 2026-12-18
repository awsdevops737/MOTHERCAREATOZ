// Season shown in the home page hero. Change FORCE_SEASON to "winter", "summer" or "monsoon" to pin it.
export const FORCE_SEASON = null;

export function currentSeason(d = new Date()) {
  if (FORCE_SEASON) return FORCE_SEASON;
  const m = d.getMonth(); // 0 = January
  if (m >= 10 || m <= 1) return "winter"; // Nov - Feb
  if (m <= 4) return "summer"; // Mar - May
  return "monsoon"; // Jun - Oct
}

// Put your own photos at these paths inside public/images/hero/ (see IMAGES.md).
export const SEASONS = {
  winter: {
    cls: "winter",
    kicker: "Winter collection",
    title: "Keep your little one warm and cosy",
    text: "Soft caps, socks, bodysuits and blankets for chilly days and nights.",
    cta: "Shop winter wear",
    cat: "Clothing",
    image: "/images/hero/winter.jpg",
    alt: "Baby dressed in warm winter clothes",
  },
  summer: {
    cls: "summer",
    kicker: "Summer collection",
    title: "Light, breathable and ready for sunshine",
    text: "Soft cotton bodysuits and everyday care to keep baby cool and comfy.",
    cta: "Shop summer wear",
    cat: "Clothing",
    image: "/images/hero/summer.jpg",
    alt: "Baby in light cotton clothes outdoors",
  },
  monsoon: {
    cls: "monsoon",
    kicker: "Monsoon essentials",
    title: "Stay dry, clean and cosy this monsoon",
    text: "Diapers, wipes and laundry care for the rainy season.",
    cta: "Shop essentials",
    cat: "Diapers",
    image: "/images/hero/monsoon.jpg",
    alt: "Parent and baby on a rainy day",
  },
};
