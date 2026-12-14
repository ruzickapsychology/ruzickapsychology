/**
 * Where a consultation inquiry came from, recorded in the visitor's own browser
 * and sent only with the contact form. Same record the eSEOspace fleet keeps in
 * a first-party cookie (`f` first outside touch, `l` latest outside touch, `n`
 * pages viewed); here it lives in localStorage because the form is delivered by
 * the eSEOspace lead relay on another domain, which cannot read this site's
 * cookies. No name, contact detail or typed text is ever stored here.
 */

export type VisitTouch = {
  /** Time of the touch, ms since epoch. */
  t: number;
  /** Landing page path (no query string). */
  lp: string;
  /** Outside referrer (empty for direct or same-site). */
  ref: string;
  /** Campaign and ad-click parameters from the landing URL. */
  q: Record<string, string>;
};

export type VisitSource = { f: VisitTouch; l?: VisitTouch; n: number };

export const VISIT_SOURCE_KEY = "rp_src";
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const CAMPAIGN_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "fbclid",
  "li_fat_id",
] as const;

function stripHost(host: string) {
  return host.replace(/^www\./, "");
}

export function readVisitSource(
  storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage,
): VisitSource | null {
  try {
    const raw = storage?.getItem(VISIT_SOURCE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as VisitSource;
    if (!value?.f || typeof value.f.t !== "number") return null;
    if (Date.now() - value.f.t > MAX_AGE_MS) return null;
    return value;
  } catch {
    return null;
  }
}

/** Call once per page view (including client-side navigations). */
export function recordPageView(
  location: Pick<Location, "pathname" | "search" | "hostname">,
  referrer: string,
  storage:
    Pick<Storage, "getItem" | "setItem"> | undefined = globalThis.localStorage,
  now = Date.now(),
): VisitSource | null {
  try {
    const params = new URLSearchParams(location.search);
    const q: Record<string, string> = {};
    for (const key of CAMPAIGN_KEYS) {
      const value = params.get(key);
      if (value) q[key] = value.slice(0, 150);
    }
    let ref = referrer || "";
    try {
      if (
        ref &&
        stripHost(new URL(ref).hostname) === stripHost(location.hostname)
      )
        ref = "";
    } catch {
      ref = "";
    }
    const touch: VisitTouch = {
      t: now,
      // Path only: a query string can carry anything (even an email address);
      // campaign and ad-click tags are kept separately in `q`.
      lp: location.pathname.slice(0, 300),
      ref: ref.slice(0, 200),
      q,
    };
    const previous = readVisitSource(storage);
    const fromOutside = Boolean(ref) || Object.keys(q).length > 0;
    const next: VisitSource = previous
      ? { ...previous, ...(fromOutside ? { l: touch } : {}) }
      : { f: touch, n: 0 };
    next.n = (next.n || 0) + 1;
    storage?.setItem(VISIT_SOURCE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
