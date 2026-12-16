import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const data = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "scripts/data/stronger-together-dec16.json"),
    "utf8",
  ),
);
const copy = JSON.stringify(data);

describe("Stronger Together page copy (16 Dec 2026)", () => {
  it("keeps the site's punctuation and claims rules", () => {
    expect(copy).not.toMatch(/\u2014/);
    expect(copy).not.toMatch(
      /\b(save your marriage|fix|guarantee|cure|specialist|expert|best)\b/i,
    );
  });

  it("states the facts Dr. Ruzicka gave", () => {
    expect(data.overview).toContain("$175 per couple");
    expect(data.overview).toContain("up to six couples");
    expect(data.overview).toContain("5:00 to 6:30 p.m.");
    expect(data.intro).toContain(
      "You do not have to wait until your relationship is in crisis to give it meaningful care.",
    );
    expect(data.whatToExpect).toContain("(585) 222-SAFE (7233)");
    expect(data.whatToExpect).toContain("not a substitute");
  });

  it("schedules Friday 5:00 to 6:30 p.m. New York time sessions", () => {
    const day = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/New_York",
    });
    for (const session of data.sessions) {
      expect(day.format(new Date(session.startsAt))).toBe("Friday 5:00 PM");
      expect(
        new Date(session.endsAt).getTime() -
          new Date(session.startsAt).getTime(),
      ).toBe(90 * 60 * 1000);
    }
    expect(data.sessions.map((s: { key: string }) => s.key)).toEqual([
      "session-2027-01-08",
      "session-2027-02-05",
      "session-2027-03-05",
    ]);
  });
});
