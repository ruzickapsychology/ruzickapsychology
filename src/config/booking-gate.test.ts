import { describe, expect, it } from "vitest";
import {
  BOOKING_GATE_PATH,
  gateDestinations,
  gateHref,
  gateTarget,
  profileGateTarget,
  splitName,
} from "./booking-gate";

const PT_PROFILE =
  "https://www.psychologytoday.com/us/therapists/christina-ruzicka-rochester-ny/912736";

describe("booking gate targets", () => {
  it("gates the Psychology Today practitioner profile", () => {
    expect(profileGateTarget(PT_PROFILE)).toBe("psychologytoday");
    expect(gateHref("psychologytoday")).toBe(
      `${BOOKING_GATE_PATH}?to=psychologytoday`,
    );
  });

  it("leaves Psychology Today articles, other profiles and empty values direct", () => {
    expect(
      profileGateTarget(
        "https://www.psychologytoday.com/us/blog/some-column/202401/some-post",
      ),
    ).toBeNull();
    expect(
      profileGateTarget(
        "https://imagorelationshipswork.com/profile/christinaruzicka/",
      ),
    ).toBeNull();
    expect(
      profileGateTarget("https://christina-ruzicka.clientsecure.me"),
    ).toBeNull();
    expect(profileGateTarget(undefined)).toBeNull();
  });

  it("reads the onward URL from the CMS profile list", () => {
    expect(
      gateDestinations([
        { url: "https://imagorelationshipswork.com/profile/christinaruzicka/" },
        { url: PT_PROFILE },
      ]),
    ).toEqual({ psychologytoday: PT_PROFILE });
    expect(gateDestinations(undefined)).toEqual({});
  });

  it("falls back to the default platform for unknown ?to= values", () => {
    expect(gateTarget("psychologytoday")).toBe("psychologytoday");
    expect(gateTarget("toString")).toBe("psychologytoday");
    expect(gateTarget(null)).toBe("psychologytoday");
  });

  it("splits one name field into the relay's first and last names", () => {
    expect(splitName("  Jane   Q  Doe ")).toEqual({
      firstName: "Jane",
      lastName: "Q Doe",
    });
    expect(splitName("Jane")).toEqual({ firstName: "Jane", lastName: "" });
  });
});
