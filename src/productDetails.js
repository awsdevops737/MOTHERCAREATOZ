// Starter descriptions, bullet points and attributes for the sample products.
// Once you edit a product in Admin > Products > "Product details", the saved values replace these.
// Please review the wording so it matches your real products.
export const DETAILS = {
  p1: {
    description: "Everyday diapers in size Medium, in a value pack of 62. Made for babies of about 6 to 12 months, with a soft inner layer and a stretchy, snug waist.",
    bullets: ["Value pack of 62 diapers, size Medium", "Soft inner layer for gentle everyday wear", "Stretchy waistband for a snug, comfortable fit", "Suitable for babies of about 6 to 12 months", "Easy returns within 7 days of delivery"],
    attributes: { "Pack size": "62 pieces", Size: "Medium" },
  },
  p2: {
    description: "Newborn-friendly diapers in size Small, in a pack of 42. A soft, gentle fit for the first months.",
    bullets: ["Pack of 42 diapers, size Small", "Soft, gentle fit designed for newborns", "Easy-to-fasten tabs", "Suitable for babies of about 0 to 6 months", "Easy returns within 7 days of delivery"],
    attributes: { "Pack size": "42 pieces", Size: "Small" },
  },
  p3: {
    description: "A 250 ml feeding bottle with an anti-colic design to help make feeding time calmer for baby and parent.",
    bullets: ["250 ml capacity", "Anti-colic design", "Easy to hold and easy to clean", "Suitable from birth", "Easy returns within 7 days of delivery"],
    attributes: { Capacity: "250 ml" },
  },
  p4: {
    description: "A silicone weaning spoon set for baby's first solid foods, with soft tips and easy-to-hold handles.",
    bullets: ["Set of silicone weaning spoons", "Soft tips, gentle on gums", "Easy-grip handles", "Suitable for 6 to 12 months", "Easy returns within 7 days of delivery"],
    attributes: { Material: "Silicone" },
  },
  p5: {
    description: "A gentle baby shampoo in a 200 ml bottle for regular bath time.",
    bullets: ["200 ml bottle", "Gentle formula made for babies", "Easy to lather and rinse", "Suitable from birth", "Easy returns within 7 days of delivery"],
    attributes: { "Net quantity": "200 ml" },
  },
  p6: {
    description: "A moisturising baby lotion in a 400 ml bottle, to keep delicate skin soft after bath time.",
    bullets: ["400 ml bottle", "Moisturising daily lotion", "Soft, smooth feel", "Suitable from birth", "Easy returns within 7 days of delivery"],
    attributes: { "Net quantity": "400 ml" },
  },
  p7: {
    description: "A pack of 3 soft cotton bodysuits for everyday wear, easy to put on and take off.",
    bullets: ["Pack of 3 bodysuits", "Soft cotton fabric", "Easy to dress and change", "Suitable for 0 to 6 months", "Easy returns within 7 days of delivery"],
    attributes: { "Pack size": "3 pieces", Material: "Cotton" },
  },
  p8: {
    description: "A warm cap and socks set to keep baby's head and feet cosy in cooler weather.",
    bullets: ["Cap and socks set", "Warm and soft", "Stretchy for an easy fit", "Suitable for 6 to 12 months", "Easy returns within 7 days of delivery"],
    attributes: { "Pack contents": "Cap and socks" },
  },
  p9: {
    description: "A soft plush teddy, perfect as a first cuddly friend.",
    bullets: ["Soft plush fabric", "Easy for little hands to hold", "A comforting first toy", "Suitable for 1 to 3 years", "Easy returns within 7 days of delivery"],
    attributes: { Material: "Plush" },
  },
  p10: {
    description: "A set of colourful stacking rings that helps baby practise grasping and stacking.",
    bullets: ["Stacking rings set", "Bright colours to catch baby's eye", "Helps hand and eye coordination", "Suitable for 6 to 12 months", "Easy returns within 7 days of delivery"],
    attributes: {},
  },
  p11: {
    description: "Baby wipes in a value pack of 3 packs with 72 wipes each, for quick clean-ups at home and on the go.",
    bullets: ["3 packs of 72 wipes (216 wipes in total)", "Soft wipes for everyday use", "Handy for nappy changes and quick clean-ups", "Suitable from birth", "Easy returns within 7 days of delivery"],
    attributes: { "Pack size": "3 packs x 72 wipes" },
  },
  p12: {
    description: "A 1 litre baby laundry liquid for washing baby's clothes, muslins and bedding.",
    bullets: ["1 litre bottle", "Made for washing baby clothes", "Easy to measure and pour", "Suitable from birth", "Easy returns within 7 days of delivery"],
    attributes: { "Net quantity": "1 L" },
  },
};

// Used for any product without saved details (for example, products you add later).
export function defaultDetails(p) {
  const starter = DETAILS[p.id] || {};
  const age = p.age ? `Suitable for ${p.age}` : null;
  return {
    description: starter.description || `${p.name}${p.brand ? ` from ${p.brand}` : ""}, from MotherCare's ${p.category || "baby"} range.`,
    bullets: starter.bullets || [p.brand && `Brand: ${p.brand}`, age, "Easy returns within 7 days of delivery", "Free delivery on orders above ₹499"].filter(Boolean),
    attributes: {
      ...(p.brand ? { Brand: p.brand } : {}),
      Category: p.category || "General",
      ...(p.age ? { "Suitable age": p.age } : {}),
      ...(starter.attributes || {}),
      "Item code": String(p.id).toUpperCase(),
    },
  };
}
