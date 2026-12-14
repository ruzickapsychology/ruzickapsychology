"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { sanitizeAnalyticsEvent } from "@/lib/analytics-privacy";
import { recordPageView } from "@/lib/lead-source";

/** Nonvisual instrumentation, deliberately scoped to the public site layout. */
export function SiteAnalytics() {
  const pathname = usePathname();
  const firstView = useRef(true);

  // How this visit reached the site, kept in the visitor's browser and sent
  // only with the consultation form (see src/lib/lead-source.ts). The browser
  // keeps the original referrer across client-side navigations, so only the
  // first view of a page load can carry it.
  useEffect(() => {
    recordPageView(window.location, firstView.current ? document.referrer : "");
    firstView.current = false;
  }, [pathname]);

  return (
    <>
      <Analytics beforeSend={sanitizeAnalyticsEvent} />
      <SpeedInsights beforeSend={sanitizeAnalyticsEvent} />
      {/* eSEOspace phone-tap counter: one anonymous count per tel: link tap. */}
      <Script src="/eseo-calls.js" strategy="afterInteractive" />
    </>
  );
}
