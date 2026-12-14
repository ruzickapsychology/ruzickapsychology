import { describe, expect, it } from "vitest";
import {
  readVisitSource,
  recordPageView,
  VISIT_SOURCE_KEY,
} from "@/lib/lead-source";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    raw: () => data.get(VISIT_SOURCE_KEY),
  };
}

const page = (pathname: string, search = "") => ({
  pathname,
  search,
  hostname: "www.ruzickapsychology.com",
});

describe("lead source visit record", () => {
  it("keeps the first outside touch and counts pages", () => {
    const storage = memoryStorage();
    const start = Date.now();
    recordPageView(
      page("/blog/does-couples-therapy-work", "?utm_source=newsletter&x=1"),
      "https://www.google.com/",
      storage,
      start,
    );
    recordPageView(page("/pricing"), "", storage, start + 1000);
    const visit = recordPageView(page("/contact"), "", storage, start + 2000)!;

    expect(visit.n).toBe(3);
    expect(visit.f).toEqual({
      t: start,
      lp: "/blog/does-couples-therapy-work",
      ref: "https://www.google.com/",
      q: { utm_source: "newsletter" },
    });
    expect(visit.l).toBeUndefined();
  });

  it("records a later outside visit as the latest touch, not the first", () => {
    const storage = memoryStorage();
    recordPageView(page("/"), "https://www.bing.com/", storage, Date.now());
    const visit = recordPageView(
      page("/", "?gclid=abc123"),
      "",
      storage,
      Date.now() + 1000,
    )!;
    expect(visit.f.ref).toBe("https://www.bing.com/");
    expect(visit.l?.q).toEqual({ gclid: "abc123" });
  });

  it("ignores same-site referrers and expired or broken records", () => {
    const storage = memoryStorage();
    const visit = recordPageView(
      page("/about"),
      "https://ruzickapsychology.com/",
      storage,
    )!;
    expect(visit.f.ref).toBe("");

    storage.setItem(VISIT_SOURCE_KEY, "{broken");
    expect(readVisitSource(storage)).toBeNull();

    storage.setItem(
      VISIT_SOURCE_KEY,
      JSON.stringify({ f: { t: 0, lp: "/", ref: "", q: {} }, n: 1 }),
    );
    expect(readVisitSource(storage)).toBeNull();
  });

  it("never stores anything the visitor typed", () => {
    const storage = memoryStorage();
    recordPageView(page("/contact", "?email=a@b.com"), "", storage);
    expect(storage.raw()).not.toContain("a@b.com");
  });
});
