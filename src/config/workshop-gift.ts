/**
 * Stronger Together gift certificates. Dr. Ruzicka liked the idea on
 * 16 Dec 2026; terms are proposed defaults for her approval.
 *
 * New York General Business Law 396-i (read 17 Dec 2026, revision of
 * 2023-06-23) applies to a certificate for services sold by a small practice:
 * - an offer or ad must carry GIFT_TERMS_NOTICE, with the terms shown before
 *   purchase (subd. 2-a, 3);
 * - funds may not expire earlier than nine years after issue, and no fees of
 *   any kind (subd. 5, 5-a), so these certificates never expire;
 * - the seller must show a prepaid card scam warning (subd. 2-b);
 *   GIFT_SCAM_NOTICE follows the Department of State model notice.
 */

/** Anchor of the gift section on the workshop page. */
export const WORKSHOP_GIFT_ID = "gift";

/** Statement required by GBL 396-i(2-a) in every gift certificate offer. */
export const GIFT_TERMS_NOTICE =
  "TERMS AND CONDITIONS ARE APPLIED TO GIFT CERTIFICATES/GIFT CARDS";

/** One certificate covers one workshop for one couple, at the per-couple fee. */
export const GIFT_PRICE_USD = 175;

/** Choices in the gift form: how many workshops the certificate covers. */
export const GIFT_QUANTITIES = [1, 2, 3] as const;

export function giftQuantityLabel(count: number) {
  return `${count} workshop${count === 1 ? "" : "s"} ($${count * GIFT_PRICE_USD})`;
}

/** How a gift request moves from the public form to a certificate. */
export const GIFT_STEPS = [
  {
    title: "Request a certificate",
    body: "Send the short form below with your name, contact details and how many workshops you would like to give.",
  },
  {
    title: "Payment is arranged privately",
    body: "Christina replies within 2 business days to arrange payment. Nothing is charged on this website.",
  },
  {
    title: "A certificate to give",
    body: "You receive a printable certificate with its own number. The couple uses that number when they request a place.",
  },
] as const;

/** Terms shown on the page and printed on every certificate (GBL 396-i(3)). */
export const GIFT_TERMS = [
  "Each certificate covers one Stronger Together workshop for one couple, on any date with space available.",
  "Certificates do not expire, and there are no fees of any kind.",
  "Both partners complete the same private suitability screening as every couple before a place is confirmed. If the workshop is not the right fit, the purchaser receives a full refund.",
  "An unused certificate can be refunded to the purchaser on request.",
  "The couple may pass the certificate on to another couple.",
  "A lost certificate can be replaced: every certificate number is kept on file. Call the office to have it reissued.",
] as const;

/** Prepaid card scam warning (GBL 396-i(2-b)), after the NY Department of State model notice. */
export const GIFT_SCAM_NOTICE = {
  title: "Be aware: gift cards are for gifts, NOT payments.",
  body: "Buying a gift card to pay someone? SCAM ALERT! If anyone insists you pay with gift cards, decline the offer and report the incident to the NYS Division of Consumer Protection at 800-697-1220.",
} as const;
