/**
 * eSEOspace lead relay: emails an inquiry to the practice (BCC eSEOspace),
 * screens it with the fleet spam rules and keeps it in the agency's leads
 * backend. The practice's hosting has no mail credentials, so delivery runs
 * on the agency's service; recipients are fixed there, not sent from here.
 * Extra forms on the site pick their relay template with `form` (the relay
 * knows "workshop" for Stronger Together seat requests).
 */
export const LEAD_ENDPOINT = "https://eseospace-leads.vercel.app/api/lead";

/**
 * Text honeypot. Its name and label must not look like anything a browser or
 * password manager autofills (company, organization, address, url, name...):
 * Chrome fills off-screen fields it recognises, and a filled honeypot silently
 * drops a real visitor's inquiry. That happened with the old "company" field.
 */
export const HONEYPOT_FIELD = "rp_hp_7k";

export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
