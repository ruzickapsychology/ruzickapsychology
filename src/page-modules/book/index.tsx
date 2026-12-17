import { Suspense } from "react";
import { ContentSection } from "@/components/content-section";
import { PageHeader, PageHeaderContent } from "@/components/page-header";
import { PageShell } from "@/components/page-shell";
import { Stack } from "@/components/stack";
import { TextLink } from "@/components/text-link";
import { TrackedExternalLink } from "@/components/tracked-external-link";
import { Text } from "@/components/typography";
import {
  DEFAULT_GATE_TARGET,
  GATE_TARGETS,
  type GateTarget,
} from "@/config/booking-gate";
import {
  BookingGateForm,
  BookingGateHeader,
  BookingGateHeaderText,
} from "./booking-gate-form";

/**
 * /book: the short form before the Psychology Today profile (17 Dec 2026).
 * noindex and out of the sitemap; ?to= names the platform.
 */
export function BookPage({
  destinations,
  phone,
}: {
  destinations: Partial<Record<GateTarget, string>>;
  phone?: string;
}) {
  const direct = Object.entries(destinations) as [GateTarget, string][];
  return (
    <PageShell>
      <PageHeader>
        <PageHeaderContent variant="editorial">
          <Suspense
            fallback={<BookingGateHeaderText to={DEFAULT_GATE_TARGET} />}
          >
            <BookingGateHeader />
          </Suspense>
        </PageHeaderContent>
      </PageHeader>

      <ContentSection containerSize="md" size="spacious">
        <Stack gap="lg">
          <Suspense fallback={null}>
            <BookingGateForm destinations={destinations} />
          </Suspense>
          <noscript>
            <Stack gap="xs">
              {direct.map(([key, url]) => (
                <Text key={key}>
                  <a href={url} data-gate-direct={key}>
                    Go to Dr. Ruzicka&rsquo;s {GATE_TARGETS[key].label} profile
                  </a>
                </Text>
              ))}
            </Stack>
          </noscript>
          <Text tone="subdued">
            Prefer to talk first?{" "}
            {phone ? (
              <>
                Call{" "}
                <TrackedExternalLink
                  href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                  event="phone_click"
                  target="_self"
                >
                  {phone}
                </TrackedExternalLink>{" "}
                or use the{" "}
              </>
            ) : (
              "Use the "
            )}
            <TextLink variant="inline" href="/contact">
              contact form
            </TextLink>
            .
          </Text>
        </Stack>
      </ContentSection>
    </PageShell>
  );
}
