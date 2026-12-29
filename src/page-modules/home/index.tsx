import type { ComponentProps } from "react";
import Image from "next/image";
import { ActionGroup } from "@/components/action-group";
import { CircularPortrait } from "@/components/circular-portrait";
import {
  ContentHeader,
  ContentHeaderActions,
  ContentHeaderDescription,
  ContentHeaderEyebrow,
  ContentHeaderTitle,
} from "@/components/content-header";
import { CtaSection } from "@/components/cta-section";
import { GridContainer } from "@/components/grid";
import { HeroBadge } from "@/components/hero-badge";
import { HeaderSentinel } from "@/components/header-sentinel";
import {
  ImmersivePageHeader,
  ImmersivePageHeaderContent,
  ImmersivePageHeaderJumpLink,
  ImmersivePageHeaderNavigation,
} from "@/components/immersive-page-header";
import { PageShell } from "@/components/page-shell";
import { Section } from "@/components/section";
import { TextLink } from "@/components/text-link";
import { CtaLink } from "@/components/cta-link";
import { imageBlurData, imageSrc } from "@/config/cms-images";
import { serviceHref } from "@/config/services";
import { PRACTICE_NEARBY, PRACTITIONER_LICENSE } from "@/config/site";
import {
  getAvailabilityBadgeMessages,
  getAvailabilityContext,
  getAvailabilityCtaContent,
  getInquiryCtaLabel,
} from "@/config/availability";
import type {
  AboutPageContent,
  HomePageContent,
  SiteSettings,
} from "@/data/cms";
import { HomeSpecialties } from "./specialties";
import { HomeWorkshop } from "./workshop";
import styles from "./styles.module.css";
import { Sunlight } from "./sunlight";
import { AuthorCard } from "@/components/author-card";
import { JsonLd } from "@/components/json-ld";
import { lastReviewedFor } from "@/config/review-dates";
import { reviewedPageJsonLd } from "@/config/seo";
import { ContentSection } from "@/components/content-section";

/** "Reviewed by" card + WebPage reviewedBy: user instruction 23 Nov 2026 ("fix it all"). */
export function HomePage({
  home,
  site,
  about = null,
  workshopSessions = [],
}: {
  home: HomePageContent;
  site: SiteSettings | null;
  about?: AboutPageContent | null;
  /** Upcoming workshop dates, soonest first. The strip hides without one. */
  workshopSessions?: ComponentProps<typeof HomeWorkshop>["sessions"];
}) {
  const availability = getAvailabilityContext(
    site?.availabilityStatus,
    site?.availabilityMessaging,
  );
  const availabilityBadgeMessages = getAvailabilityBadgeMessages(
    availability.status,
    site?.availabilityBadgeMessages,
  );
  const heroCtaHref = availability.isClosed ? "/specialties" : "/contact";
  const heroCtaEvent = availability.isClosed
    ? "specialties_cta_click"
    : "consultation_cta_click";
  const heroCtaLabel = availability.isClosed
    ? availability.copy?.heroCta
    : getInquiryCtaLabel(
        availability.status,
        site?.availabilityMessaging,
        site?.consultationCtaLabel,
      );
  const cta = getAvailabilityCtaContent({
    status: availability.status,
    messaging: site?.availabilityMessaging,
    consultationLabel: site?.consultationCtaLabel,
    defaults: {
      heading: home.cta.heading,
      body: home.cta.body,
    },
  });

  const heroImageSrc = imageSrc(home.hero.backgroundImage);
  const heroBlurData = imageBlurData(home.hero.backgroundImage);

  return (
    <PageShell>
      {about?.heading ? (
        <JsonLd
          data={reviewedPageJsonLd({
            path: "/",
            name: home.hero.heading,
            type: "WebPage",
          })}
        />
      ) : null}
      {/* hero */}
      <ImmersivePageHeader
        readability="dark"
        className={styles.hero}
        media={
          heroImageSrc ? (
            <Image
              alt={home.hero.backgroundImage?.alt ?? ""}
              className={styles.heroImage}
              decoding="async"
              fetchPriority="high"
              fill
              loading="eager"
              placeholder={heroBlurData ? "blur" : "empty"}
              blurDataURL={heroBlurData}
              quality={75}
              sizes="100vw"
              src={heroImageSrc}
            />
          ) : null
        }
      >
        <ImmersivePageHeaderContent>
          <div className={styles.heroContent}>
            {availabilityBadgeMessages ? (
              <HeroBadge messages={availabilityBadgeMessages} />
            ) : null}
            <ContentHeader
              tone="inverse"
              gap="none"
              width="lg"
              className={styles.heroText}
            >
              <ContentHeaderEyebrow>{home.hero.kicker}</ContentHeaderEyebrow>
              <ContentHeaderTitle as="h1" size="display">
                {home.hero.heading}
              </ContentHeaderTitle>
              <ContentHeaderDescription>
                {home.hero.body}
              </ContentHeaderDescription>
              {heroCtaLabel ? (
                <ContentHeaderActions>
                  <ActionGroup align="center">
                    <CtaLink
                      href={heroCtaHref}
                      event={heroCtaEvent}
                      variant="primary"
                      tone="inverse"
                    >
                      {heroCtaLabel}
                    </CtaLink>
                  </ActionGroup>
                </ContentHeaderActions>
              ) : null}
            </ContentHeader>
          </div>
        </ImmersivePageHeaderContent>
        <ImmersivePageHeaderNavigation aria-label="Hero navigation">
          <ImmersivePageHeaderJumpLink
            href={
              workshopSessions.length ? "#home-workshop" : "#home-specialties"
            }
            aria-label={
              workshopSessions.length
                ? "Continue to the couples workshop"
                : "Continue to therapy specialties"
            }
          >
            ↓
          </ImmersivePageHeaderJumpLink>
        </ImmersivePageHeaderNavigation>
      </ImmersivePageHeader>
      <HeaderSentinel />

      <HomeWorkshop sessions={workshopSessions} />

      <HomeSpecialties specialties={home.specialties} />

      {/* about preview */}
      <Section size="spacious" tone="feature">
        <GridContainer size="xl" layout="portrait" align="center">
          <CircularPortrait
            image={home.about.portraitImage}
            alt={home.about.portraitImage?.alt ?? "Dr. Christina Ruzicka"}
            size="sm"
            imageSizes="(min-width: 768px) 300px, 80vw"
          />
          <ContentHeader align="centerLeft" width="lg" gap="none">
            <ContentHeaderEyebrow>{home.about.eyebrow}</ContentHeaderEyebrow>
            <ContentHeaderTitle>{home.about.heading}</ContentHeaderTitle>
            <ContentHeaderDescription>
              {home.about.body}
            </ContentHeaderDescription>
            <ContentHeaderActions>
              <TextLink href="/about">{home.about.cta}</TextLink>
            </ContentHeaderActions>
          </ContentHeader>
        </GridContainer>
      </Section>

      {site ? (
        <Section size="spacious" className={styles.sunlitSection}>
          <Sunlight />
          <GridContainer size="xl" className={styles.sunlitContent}>
            <ContentHeader align="left" gap="none" className={styles.localCopy}>
              <ContentHeaderEyebrow>
                Therapy in Rochester & New York
              </ContentHeaderEyebrow>
              <ContentHeaderTitle>
                In-person on South Avenue. Virtual throughout New York.
              </ContentHeaderTitle>
              <ContentHeaderDescription>
                Meet with Dr. Christina Ruzicka at {site.address.streetAddress}{" "}
                in Rochester, or ask about{" "}
                <TextLink href={serviceHref("online-therapy")} variant="inline">
                  online therapy
                </TextLink>{" "}
                for clients located across New York. {PRACTICE_NEARBY}
              </ContentHeaderDescription>
              <ContentHeaderActions>
                <TextLink href="/contact">
                  View location and get started
                </TextLink>
              </ContentHeaderActions>
            </ContentHeader>
          </GridContainer>
        </Section>
      ) : null}

      {about?.heading ? (
        <ContentSection size="compact" containerSize="md">
          <AuthorCard
            label="Reviewed by"
            aria-label="Page reviewer"
            name={about.heading}
            credentials={about.credentials}
            license={PRACTITIONER_LICENSE.label}
            reviewedOn={lastReviewedFor("/")}
            image={about.portraitImage}
            href="/about"
          />
        </ContentSection>
      ) : null}

      {/* CTA band */}
      <CtaSection
        phone={site?.phone}
        heading={cta.heading}
        body={cta.body}
        cta={cta.label}
        backgroundImage={home.cta.backgroundImage}
      />
    </PageShell>
  );
}
