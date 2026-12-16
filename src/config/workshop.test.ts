import { describe, expect, it } from "vitest";
import {
  WORKSHOP_CALLOUT_PAGES,
  WORKSHOP_PAGE_PATH,
  hasWorkshopCallout,
  workshopCalloutFor,
} from "./workshop";

const jan8 = {
  startsAt: "2027-01-08T22:00:00.000Z",
  endsAt: "2027-01-08T23:30:00.000Z",
};

describe("workshop callout", () => {
  it("shows the next session date and time in Rochester time", () => {
    const card = workshopCalloutFor("/specialties/couples-therapy", [jan8]);
    expect(card?.href).toBe(WORKSHOP_PAGE_PATH);
    expect(card?.description).toContain(
      "Next session: Friday, January 8, 5:00 PM to 6:30 PM.",
    );
    expect(card?.description).toContain("$175 per couple");
  });

  it("falls back to the page when no date is scheduled", () => {
    const card = workshopCalloutFor("/specialties/couples-therapy", []);
    expect(card?.description).toContain("See the page for upcoming dates.");
  });

  it("is off for pages without a card, including the workshop page", () => {
    expect(workshopCalloutFor("/specialties/anxiety-therapy", [jan8])).toBe(
      null,
    );
    expect(hasWorkshopCallout(WORKSHOP_PAGE_PATH)).toBe(false);
  });

  it("never uses fix-or-save wording", () => {
    for (const copy of Object.values(WORKSHOP_CALLOUT_PAGES)) {
      expect(`${copy.title} ${copy.text}`).not.toMatch(
        /\b(fix|save|broken|guarantee)/i,
      );
    }
  });
});
