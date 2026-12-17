import { describe, expect, it } from "vitest";
import {
  GIFT_QUANTITIES,
  GIFT_SCAM_NOTICE,
  GIFT_STEPS,
  GIFT_TERMS,
  GIFT_TERMS_NOTICE,
  giftQuantityLabel,
} from "@/config/workshop-gift";

const allCopy = [
  GIFT_TERMS_NOTICE,
  ...GIFT_TERMS,
  GIFT_SCAM_NOTICE.title,
  GIFT_SCAM_NOTICE.body,
  ...GIFT_STEPS.flatMap((step) => [step.title, step.body]),
].join("\n");

describe("Stronger Together gift certificates (NY GBL 396-i)", () => {
  it("carries the statement required in every offer, word for word", () => {
    expect(GIFT_TERMS_NOTICE).toBe(
      "TERMS AND CONDITIONS ARE APPLIED TO GIFT CERTIFICATES/GIFT CARDS",
    );
  });

  it("never expires, charges no fees and states refunds and replacement", () => {
    const terms = GIFT_TERMS.join(" ");
    expect(terms).toMatch(/do not expire/);
    expect(terms).toMatch(/no fees of any kind/);
    expect(terms).toMatch(/full refund/);
    expect(terms).toMatch(/refunded to the purchaser on request/);
    expect(terms).toMatch(/lost certificate can be replaced/i);
    expect(terms).not.toMatch(/expires? (on|after|within)|valid (for|until)/i);
  });

  it("keeps screening first for gift recipients", () => {
    expect(GIFT_TERMS.join(" ")).toMatch(/private suitability screening/);
  });

  it("shows the prepaid card scam warning with the state helpline", () => {
    expect(GIFT_SCAM_NOTICE.title).toMatch(/gifts, NOT payments/);
    expect(GIFT_SCAM_NOTICE.body).toContain(
      "NYS Division of Consumer Protection at 800-697-1220",
    );
  });

  it("prices each workshop at the per-couple fee", () => {
    expect(GIFT_QUANTITIES.map(giftQuantityLabel)).toEqual([
      "1 workshop ($175)",
      "2 workshops ($350)",
      "3 workshops ($525)",
    ]);
  });

  it("uses no em dashes and never promises to save a relationship", () => {
    expect(allCopy).not.toMatch(/\u2014/);
    expect(allCopy).not.toMatch(/\bsave\b|\bfix\b|guarantee/i);
  });
});
