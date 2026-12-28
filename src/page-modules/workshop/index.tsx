import type { Route } from "next";
import { AuthorCard } from "@/components/author-card";
import { BotanicalStudy } from "@/components/botanical-study";
import { BreadcrumbTrail } from "@/components/breadcrumb-trail";
import { buttonVariants } from "@/components/button";
import {
  ContentHeader,
  ContentHeaderActions,
  ContentHeaderEyebrow,
  ContentHeaderTitle,
} from "@/components/content-header";
import { ContentSection } from "@/components/content-section";
import {
  DisclosureContent,
  DisclosureItem,
  DisclosureList,
  DisclosureTitle,
  DisclosureTrigger,
} from "@/components/disclosure-list";
import {
  EditorialLinkCard,
  EditorialLinkCardGrid,
} from "@/components/editorial-link-card";
import { JsonLd } from "@/components/json-ld";
import {
  PageHeader,
  PageHeaderBreadcrumbs,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderTitle,
} from "@/components/page-header";
import { PageShell } from "@/components/page-shell";
import { PortableContent } from "@/components/portable-content";
import { Stack } from "@/components/stack";
import { TextLink } from "@/components/text-link";
import { Eyebrow, Heading, Text } from "@/components/typography";
import type {
  AboutPageContent,
  ServicePageContent,
  SiteSettings,
} from "@/data/cms";
import { lastReviewedFor } from "@/config/review-dates";
import {
  faqPageJsonLd,
  serviceEventsJsonLd,
  serviceJsonLd,
  upcomingSessions,
} from "@/config/seo";
import { PRACTITIONER_LICENSE } from "@/config/site";
import {
  formatWorkshopDay,
  formatWorkshopTime,
  WORKSHOP_REQUEST_ID,
  workshopSessionOption,
} from "@/config/workshop";
import {
  GIFT_PRICE_USD,
  GIFT_SCAM_NOTICE,
  GIFT_STEPS,
  GIFT_TERMS,
  GIFT_TERMS_NOTICE,
  WORKSHOP_GIFT_ID,
} from "@/config/workshop-gift";
import { GiftRequestForm } from "./gift-form";
import { WorkshopRequestForm } from "./request-form";
import styles from "./styles.module.css";

const REQUEST_ID = WORKSHOP_REQUEST_ID;

/** How a request moves from the public form to the private portal. */
const JOIN_STEPS = [
  {
    title: "Request a place",
    body: "Send the short form below. It asks only for your names, contact details and the date you would like.",
  },
  {
    title: "Private screening",
    body: "Christina replies within 2 business days. Each partner then completes a consent and suitability-screening form through her secure client portal.",
  },
  {
    title: "Your place is confirmed",
    body: "Once both forms are complete and she has confirmed the workshop is a good fit, your place is confirmed. Payment is arranged privately.",
  },
] as const;

/**
 * Stronger Together, the couples workshop. Same Sanity document and URL as
 * the other specialty pages, laid out around dates and a request form
 * instead of a consultation.
 */
export function WorkshopPage({
  service,
  site,
  about,
  practitionerReviewed,
}: {
  service: ServicePageContent;
  site: SiteSettings;
  about: AboutPageContent | null;
  practitionerReviewed: boolean;
}) {
  const path = `/specialties/${service.slug}`;
  const reviewer = practitionerReviewed && about?.heading ? about : null;
  const sessions = upcomingSessions(service);
  const next = sessions[0];
  const price = next?.priceUsd;
  const faqJsonLd = faqPageJsonLd(
    service.faqs.map((faq) => ({
      question: faq.question,
      answer: faq.answerText,
    })),
    { path, reviewed: Boolean(reviewer) },
  );

  return (
    <PageShell>
      <JsonLd data={serviceJsonLd(service, site)} />
      <JsonLd data={faqJsonLd} />
      {serviceEventsJsonLd(service, site).map((event) => (
        <JsonLd key={String(event.startDate)} data={event} />
      ))}

      <PageHeader>
        <PageHeaderBreadcrumbs>
          <BreadcrumbTrail
            currentPath={path}
            items={[
              { label: "Home", href: "/" },
              { label: "Specialties", href: "/specialties" },
              { label: service.title },
            ]}
          />
        </PageHeaderBreadcrumbs>
        <PageHeaderContent variant="editorial">
          <PageHeaderEyebrow className={styles.identity}>
            <BotanicalStudy icon={service.icon} size="compact" />
            <span>Couples workshop in Rochester, New York</span>
          </PageHeaderEyebrow>
          <PageHeaderTitle>{service.pageHeading}</PageHeaderTitle>
          <PageHeaderDescription>{service.intro}</PageHeaderDescription>
        </PageHeaderContent>
      </PageHeader>

      <ContentSection size="compact" containerSize="md">
        <Stack gap="lg">
          <dl className={styles.facts}>
            {next ? (
              <div>
                <dt>Next workshop</dt>
                <dd>{formatWorkshopDay(next)}</dd>
              </div>
            ) : null}
            {next ? (
              <div>
                <dt>Time</dt>
                <dd>{formatWorkshopTime(next)}</dd>
              </div>
            ) : null}
            {price ? (
              <div>
                <dt>Fee</dt>
                <dd>${price} per couple</dd>
              </div>
            ) : null}
            <div>
              <dt>Where</dt>
              <dd>
                {site.address.streetAddress}, {site.address.addressLocality}
              </dd>
            </div>
          </dl>
          <div className={styles.actions}>
            <a href={`#${REQUEST_ID}`} className={buttonVariants({})}>
              Request a place →
            </a>
            {sessions.length > 1 ? (
              <TextLink href={"#upcoming" as Route}>See all dates</TextLink>
            ) : null}
            <TextLink href={`#${WORKSHOP_GIFT_ID}` as Route}>
              Give it as a gift
            </TextLink>
          </div>
          {reviewer?.heading ? (
            <AuthorCard
              label="Reviewed by"
              aria-label="Page reviewer"
              name={reviewer.heading}
              credentials={reviewer.credentials}
              license={PRACTITIONER_LICENSE.label}
              reviewedOn={lastReviewedFor(path)}
              image={reviewer.portraitImage}
              href="/about"
            />
          ) : null}
          <PortableContent value={service.overview} variant="article" />
        </Stack>
      </ContentSection>

      {sessions.length ? (
        <ContentSection
          id="upcoming"
          tone="feature"
          size="spacious"
          containerSize="xl"
        >
          <ContentHeader align="left" gap="none">
            <ContentHeaderEyebrow variant="overline">
              Upcoming workshops
            </ContentHeaderEyebrow>
            <ContentHeaderTitle>
              Friday evenings on South Avenue
            </ContentHeaderTitle>
          </ContentHeader>
          <ol className={styles.sessions}>
            {sessions.map((session) => (
              <li
                key={session._key ?? session.startsAt}
                className={styles.session}
              >
                <Eyebrow as="p" variant="label">
                  {formatWorkshopDay(session)}
                </Eyebrow>
                <Heading as="h3" size="item">
                  {session.title ?? "Theme to be announced"}
                </Heading>
                <Text variant="detail" tone="subdued">
                  {formatWorkshopTime(session)}
                  {session.priceUsd ? ` · $${session.priceUsd} per couple` : ""}
                </Text>
                {session.summary ? <Text>{session.summary}</Text> : null}
              </li>
            ))}
          </ol>
          <div className={styles.actions}>
            <a href={`#${REQUEST_ID}`} className={buttonVariants({})}>
              Request a place →
            </a>
          </div>
        </ContentSection>
      ) : null}

      <ContentSection size="spacious" layout="editorial" containerSize="xl">
        <ContentHeader align="left" gap="none">
          <ContentHeaderEyebrow variant="overline">
            Who it&rsquo;s for
          </ContentHeaderEyebrow>
          <ContentHeaderTitle>
            Is Stronger Together a fit for us?
          </ContentHeaderTitle>
        </ContentHeader>
        <ul className={styles.list}>
          {service.commonConcerns.map((concern) => (
            <li key={concern}>
              <Text>{concern}</Text>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection
        tone="muted"
        size="spacious"
        layout="editorial"
        containerSize="xl"
      >
        <ContentHeader align="left" gap="none">
          <ContentHeaderEyebrow variant="overline">
            Inside a workshop
          </ContentHeaderEyebrow>
          <ContentHeaderTitle>{service.approachHeading}</ContentHeaderTitle>
          <ContentHeaderActions>
            <TextLink href="/about">About Dr. Christina Ruzicka</TextLink>
          </ContentHeaderActions>
        </ContentHeader>
        <PortableContent value={service.approachBody} variant="article" />
      </ContentSection>

      {service.curriculum.length ? (
        <ContentSection size="spacious" layout="editorial" containerSize="xl">
          <ContentHeader align="left" gap="none">
            <ContentHeaderEyebrow variant="overline">
              The curriculum so far
            </ContentHeaderEyebrow>
            <ContentHeaderTitle>A different theme each time</ContentHeaderTitle>
          </ContentHeader>
          <ol className={styles.curriculum}>
            {service.curriculum.map((item) => (
              <li key={item._key ?? item.title}>
                <Heading as="h3" size="item">
                  {item.title}
                </Heading>
                <Text>{item.summary}</Text>
              </li>
            ))}
          </ol>
        </ContentSection>
      ) : null}

      <ContentSection
        tone="muted"
        size="spacious"
        layout="editorial"
        containerSize="xl"
      >
        <ContentHeader align="left" gap="none">
          <ContentHeaderEyebrow variant="overline">
            Privacy and fit
          </ContentHeaderEyebrow>
          <ContentHeaderTitle>
            Private by design, with screening first
          </ContentHeaderTitle>
        </ContentHeader>
        <PortableContent value={service.whatToExpect} variant="article" />
      </ContentSection>

      <ContentSection
        id={REQUEST_ID}
        size="spacious"
        layout="twoLg"
        containerSize="xl"
        align="start"
        className={styles.request}
      >
        <div className={styles.requestIntro}>
          <ContentHeader align="left" gap="none">
            <ContentHeaderEyebrow variant="overline">
              Request a place
            </ContentHeaderEyebrow>
            <ContentHeaderTitle>How joining works</ContentHeaderTitle>
          </ContentHeader>
          <ol className={styles.steps}>
            {JOIN_STEPS.map((step, index) => (
              <li key={step.title}>
                <Eyebrow as="p" variant="label">
                  {String(index + 1).padStart(2, "0")}
                </Eyebrow>
                <Heading as="h3" size="item">
                  {step.title}
                </Heading>
                <Text variant="detail">{step.body}</Text>
              </li>
            ))}
          </ol>
          {site.phone ? (
            <Text variant="detail" tone="subdued">
              Questions first? Call {site.phone} or email{" "}
              <a href={`mailto:${site.email}`}>{site.email}</a>.
            </Text>
          ) : null}
        </div>
        <WorkshopRequestForm
          sessions={sessions.map((session) => workshopSessionOption(session))}
        />
      </ContentSection>

      <ContentSection
        id={WORKSHOP_GIFT_ID}
        tone="muted"
        size="spacious"
        layout="twoLg"
        containerSize="xl"
        align="start"
        className={styles.request}
      >
        <div className={styles.requestIntro}>
          <ContentHeader align="left" gap="none">
            <ContentHeaderEyebrow variant="overline">
              Give it as a gift
            </ContentHeaderEyebrow>
            <ContentHeaderTitle>
              A Stronger Together gift certificate
            </ContentHeaderTitle>
          </ContentHeader>
          <Text>
            Give a couple you care about an evening of protected time together:
            for Valentine&rsquo;s Day, an anniversary, a wedding or a new baby.{" "}
            {`One certificate covers one workshop for one couple ($${GIFT_PRICE_USD}).`}
          </Text>
          <Text>
            A meaningful wedding, engagement or anniversary gift. Couples
            preparing for marriage are welcome, and so are couples who
            aren&rsquo;t married.
          </Text>
          <Text>
            A gift is an invitation, not an obligation. Both partners should
            want to come, and each completes the same private screening as every
            couple before a place is confirmed.
          </Text>
          <ol className={styles.steps}>
            {GIFT_STEPS.map((step, index) => (
              <li key={step.title}>
                <Eyebrow as="p" variant="label">
                  {String(index + 1).padStart(2, "0")}
                </Eyebrow>
                <Heading as="h3" size="item">
                  {step.title}
                </Heading>
                <Text variant="detail">{step.body}</Text>
              </li>
            ))}
          </ol>
          <div className={styles.terms}>
            <Heading as="h3" size="item">
              Gift certificate terms
            </Heading>
            <Text variant="detail">{GIFT_TERMS_NOTICE}</Text>
            <ul className={styles.list}>
              {GIFT_TERMS.map((term) => (
                <li key={term}>
                  <Text variant="detail">{term}</Text>
                </li>
              ))}
            </ul>
            <div className={styles.scam}>
              <Text variant="detail">
                <strong>{GIFT_SCAM_NOTICE.title}</strong>{" "}
                {GIFT_SCAM_NOTICE.body}
              </Text>
            </div>
          </div>
        </div>
        <GiftRequestForm />
      </ContentSection>

      <ContentSection tone="feature" size="spacious" containerSize="md">
        <ContentHeader align="left" gap="none">
          <ContentHeaderEyebrow variant="overline">
            Common questions
          </ContentHeaderEyebrow>
          <ContentHeaderTitle>Questions about the workshop</ContentHeaderTitle>
        </ContentHeader>
        <DisclosureList className={styles.faqList}>
          {service.faqs.map((faq) => (
            <DisclosureItem key={faq._key ?? faq.question}>
              <DisclosureTrigger>
                <DisclosureTitle>{faq.question}</DisclosureTitle>
              </DisclosureTrigger>
              <DisclosureContent>
                <PortableContent value={faq.answer} variant="compact" />
              </DisclosureContent>
            </DisclosureItem>
          ))}
        </DisclosureList>
      </ContentSection>

      {service.relatedPosts.length ? (
        <ContentSection size="spacious" containerSize="xl">
          <ContentHeader align="left" gap="none">
            <ContentHeaderEyebrow variant="overline">
              Related reading
            </ContentHeaderEyebrow>
            <ContentHeaderTitle>
              From the Ruzicka Psychology blog
            </ContentHeaderTitle>
          </ContentHeader>
          <EditorialLinkCardGrid>
            {service.relatedPosts.map((post) => (
              <EditorialLinkCard
                key={post.slug}
                href={`/blog/${post.slug}` as Route}
                eyebrow="Article"
                title={post.title}
                description={post.excerpt}
                action="Read article →"
              />
            ))}
          </EditorialLinkCardGrid>
        </ContentSection>
      ) : null}

      <ContentSection size="compact" containerSize="md">
        <EditorialLinkCard
          href={"/specialties/couples-therapy" as Route}
          eyebrow="Private couples therapy"
          title="Looking for one-on-one couples work instead?"
          description="Couples therapy with Dr. Ruzicka is tailored to your relationship, in person on South Avenue or by video anywhere in New York."
          action="About couples therapy →"
          headingAs="h2"
        />
      </ContentSection>
    </PageShell>
  );
}
