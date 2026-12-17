import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { gateDestinations } from "@/config/booking-gate";
import { pageMetadata } from "@/config/seo";
import { getSiteSettings } from "@/data/cms";
import { BookPage } from "@/page-modules/book";

// Booking gate (17 Dec 2026): a utility step before Psychology Today, so it
// stays out of search results and out of the sitemap.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Before You Go to Psychology Today",
    description:
      "Leave your name, email and phone for Dr. Christina Ruzicka, then continue to her Psychology Today profile.",
    path: "/book",
  }),
  robots: { index: false, follow: true },
};

export default async function BookRoute() {
  const site = await getSiteSettings();
  const destinations = gateDestinations(site?.externalProfiles);
  if (!Object.keys(destinations).length) notFound();

  return <BookPage destinations={destinations} phone={site?.phone} />;
}
