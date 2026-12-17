/**
 * Booking gate (17 Dec 2026, eSEOspace fleet pattern). Links to the practice's
 * Psychology Today profile open /book on this site first: the visitor leaves a
 * name, email and phone, the details go to the practice through the lead relay,
 * and the visitor is then sent on to the profile whether or not the email went
 * out. Only practitioner PROFILE links are gated; Psychology Today articles
 * cited as sources, schema sameAs and the SimplePractice client portal stay
 * direct.
 *
 * The profile URL itself stays in Sanity (siteSettings.externalProfiles);
 * links are rewritten at render time, so no CMS copy changes.
 */
export const BOOKING_GATE_PATH = "/book";

/** sessionStorage key: details already given this visit (gate or contact form). */
export const BOOKING_GATE_DONE_KEY = "rp_book_details";

/** Longest wait for the relay before the visitor is sent on anyway. */
export const BOOKING_GATE_SEND_CAP_MS = 4000;

/** Submits faster than this after the form appears are treated as automated. */
export const BOOKING_GATE_MIN_FILL_MS = 1000;

export const GATE_TARGETS = {
  psychologytoday: {
    label: "Psychology Today",
    /** Practitioner profile pages only (not /us/blog or other articles). */
    match:
      /^https?:\/\/(?:www\.)?psychologytoday\.com\/[a-z]{2}\/(?:therapists|psychiatrists|treatment-rehab|groups)\//i,
    eyebrow: "Psychology Today profile",
    heading: "Before you go to Psychology Today",
    lede: "Please leave your name, email and phone first. You then go straight on to Dr. Ruzicka’s Psychology Today profile, and she can reach you either way.",
    go: "Continue to Psychology Today",
    goingLabel: "Taking you to Psychology Today…",
  },
} as const;

export type GateTarget = keyof typeof GATE_TARGETS;

export const DEFAULT_GATE_TARGET: GateTarget = "psychologytoday";

export function gateTarget(value: unknown): GateTarget {
  return typeof value === "string" && Object.hasOwn(GATE_TARGETS, value)
    ? (value as GateTarget)
    : DEFAULT_GATE_TARGET;
}

/** The on-site link that replaces a direct link to the platform. */
export function gateHref(to: GateTarget): `/book?to=${GateTarget}` {
  return `${BOOKING_GATE_PATH}?to=${to}`;
}

/** Which gate, if any, a CMS profile URL belongs behind. */
export function profileGateTarget(url: string | undefined): GateTarget | null {
  if (!url) return null;
  for (const [key, target] of Object.entries(GATE_TARGETS)) {
    if (target.match.test(url)) return key as GateTarget;
  }
  return null;
}

/** The gate's onward URLs, taken from the CMS profile list (first match wins). */
export function gateDestinations(
  profiles: ReadonlyArray<{ url: string }> | undefined,
): Partial<Record<GateTarget, string>> {
  const destinations: Partial<Record<GateTarget, string>> = {};
  for (const profile of profiles ?? []) {
    const target = profileGateTarget(profile.url);
    if (target && !destinations[target]) destinations[target] = profile.url;
  }
  return destinations;
}

/** Split one "Your name" field into the relay's first/last name fields. */
export function splitName(name: string): {
  firstName: string;
  lastName: string;
} {
  const parts = name.replace(/\s+/g, " ").trim().split(" ");
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
}
