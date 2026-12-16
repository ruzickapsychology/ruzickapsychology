"use client";

import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { CtaLink } from "@/components/cta-link";
import { WORKSHOP_PAGE_PATH, WORKSHOP_REQUEST_ID } from "@/config/workshop";

/**
 * The bar's main action. On the workshop page it jumps to the request form
 * there, since couples asking for a place use that form, not /contact.
 */
export function MobileInquiryLink({
  label,
  ...props
}: { label: string } & Omit<
  ComponentProps<typeof CtaLink>,
  "href" | "event" | "children"
>) {
  const workshop = usePathname() === WORKSHOP_PAGE_PATH;
  return (
    <CtaLink
      data-slot="mobile-inquiry-link"
      href={workshop ? `#${WORKSHOP_REQUEST_ID}` : "/contact"}
      event={workshop ? "mobile_workshop_cta_click" : "mobile_cta_click"}
      {...props}
    >
      {workshop ? "Request a place" : label}
    </CtaLink>
  );
}
