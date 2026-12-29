/**
 * Stronger Together (the couples workshop) promotion: the short address and
 * the workshop card shown on related couples pages. Plan approved by
 * Dr. Ruzicka on 16 Dec 2026 (fill the workshop weekly).
 */

/** Sanity slug of the workshop page (route /specialties/group-therapy). */
export const WORKSHOP_SERVICE_SLUG = "group-therapy";

/** Canonical workshop page. Cards link here, never to the short address. */
export const WORKSHOP_PAGE_PATH = `/specialties/${WORKSHOP_SERVICE_SLUG}`;

/** Anchor of the request-a-place form on the workshop page. */
export const WORKSHOP_REQUEST_ID = "request-a-place";

/** Short address for flyers, listings and press; redirects to the page. */
export const WORKSHOP_SHORT_PATH = "/stronger-together";

type WorkshopCalloutCopy = { title: string; text: string };

const COUPLES_COPY: WorkshopCalloutCopy = {
  title: "Stronger Together: a couples workshop with Dr. Ruzicka",
  text: "A 90-minute, skills-based evening for up to 6 couples. You learn one relationship pattern, practice a structured conversation privately with your partner, and leave with tools to use at home. It can stand on its own or sit alongside couples therapy.",
};

/** Pages that show the workshop card, keyed by path. */
export const WORKSHOP_CALLOUT_PAGES: Readonly<
  Record<string, WorkshopCalloutCopy>
> = {
  "/specialties/couples-therapy": COUPLES_COPY,
  "/specialties/marriage-counseling": COUPLES_COPY,
  "/specialties/imago-relationship-therapy": {
    title: "Practice these conversations in a small group",
    text: "Stronger Together is Dr. Ruzicka's 90-minute couples workshop, drawing on her Imago training. Couples practice structured conversations privately with each other, with guidance, and each partner takes home a workbook for practice at home.",
  },
  "/guides/postpartum/relationship-after-baby": {
    title: "Protected time for your relationship",
    text: "Stronger Together is Dr. Ruzicka's 90-minute couples workshop for committed couples, including parents in demanding seasons like the months after a baby. You practice a structured conversation privately with your partner and leave with tools to use at home. A private suitability screening comes first.",
  },
};

/** Home page strip: short version of the approved card copy. */
export const WORKSHOP_HOME_COPY = {
  eyebrow: "Small-group couples workshop",
  title: "Stronger Together",
  text: "A 90-minute, skills-based evening with Dr. Ruzicka for up to 6 couples. Practice a structured conversation privately with your partner and leave with tools to use at home.",
} as const;

type Session = { startsAt: string; endsAt: string };

const sessionDay = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "America/New_York",
});
const sessionTime = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
});

/** "Friday, January 8, 5:00 to 6:30 PM" for the next session. */
export function formatWorkshopSession(session: Session) {
  return `${sessionDay.format(new Date(session.startsAt))}, ${sessionTime.format(
    new Date(session.startsAt),
  )} to ${sessionTime.format(new Date(session.endsAt))}`;
}

/** "Friday, January 8". */
export function formatWorkshopDay(session: Pick<Session, "startsAt">) {
  return sessionDay.format(new Date(session.startsAt));
}

/** "5:00 PM to 6:30 PM". */
export function formatWorkshopTime(session: Session) {
  return `${sessionTime.format(new Date(session.startsAt))} to ${sessionTime.format(
    new Date(session.endsAt),
  )}`;
}

/** Date choice in the request form: "Friday, January 8: <theme>". */
export function workshopSessionOption(
  session: Pick<Session, "startsAt"> & { title?: string },
) {
  const day = formatWorkshopDay(session);
  return session.title ? `${day}: ${session.title}` : day;
}

export function hasWorkshopCallout(path: string) {
  return Object.hasOwn(WORKSHOP_CALLOUT_PAGES, path);
}

/**
 * Card content for a page, or null when the page has no card. `sessions`
 * must already be the upcoming ones, soonest first (see upcomingSessions).
 */
export function workshopCalloutFor(
  path: string,
  sessions: readonly Session[],
): { title: string; description: string; href: string } | null {
  const copy = WORKSHOP_CALLOUT_PAGES[path];
  if (!copy) return null;
  const details =
    workshopNextSessionLine(sessions) ??
    "$175 per couple. See the page for upcoming dates.";
  return {
    title: copy.title,
    description: `${copy.text} ${details}`,
    href: WORKSHOP_PAGE_PATH,
  };
}

/** "Next session: Friday, January 8, 5:00 PM to 6:30 PM. $175 per couple." */
export function workshopNextSessionLine(sessions: readonly Session[]) {
  const next = sessions[0];
  return next
    ? `Next session: ${formatWorkshopSession(next)}. $175 per couple.`
    : null;
}
