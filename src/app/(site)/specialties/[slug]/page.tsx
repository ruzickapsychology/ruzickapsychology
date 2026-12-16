import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, upcomingSessions } from "@/config/seo";
import {
  getAboutPage,
  getServicePage,
  getServiceSlugsForBuild,
  getSiteSettings,
} from "@/data/cms";
import { getServiceDefinition } from "@/config/services";
import {
  WORKSHOP_SERVICE_SLUG,
  hasWorkshopCallout,
  workshopCalloutFor,
} from "@/config/workshop";
import { getServiceGuideLinks } from "@/data/guides";
import { ServicePage } from "@/page-modules/service";
import { WorkshopPage } from "@/page-modules/workshop";

export async function generateStaticParams() {
  return (await getServiceSlugsForBuild()).map((slug) => ({ slug }));
}

export async function generateMetadata(
  props: PageProps<"/specialties/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const definition = getServiceDefinition(slug);
  if (!definition) return {};

  return pageMetadata({
    title: definition.pageTitle,
    description: definition.description,
    path: `/specialties/${definition.slug}`,
  });
}

export default async function ServiceRoute(
  props: PageProps<"/specialties/[slug]">,
) {
  const { slug } = await props.params;
  const definition = getServiceDefinition(slug);
  if (!definition) notFound();

  const path = `/specialties/${definition.slug}`;
  const [service, site, about, workshopPage] = await Promise.all([
    getServicePage(definition.slug),
    getSiteSettings(),
    definition.practitionerReviewed ? getAboutPage() : null,
    hasWorkshopCallout(path) ? getServicePage(WORKSHOP_SERVICE_SLUG) : null,
  ]);
  if (!service || !site) notFound();
  if (definition.slug === WORKSHOP_SERVICE_SLUG) {
    return (
      <WorkshopPage
        service={service}
        site={site}
        about={about}
        practitionerReviewed={definition.practitionerReviewed}
      />
    );
  }
  const workshop = workshopPage
    ? workshopCalloutFor(path, upcomingSessions(workshopPage))
    : null;

  return (
    <ServicePage
      service={service}
      site={site}
      about={about}
      practitionerReviewed={definition.practitionerReviewed}
      guide={getServiceGuideLinks(definition.slug)}
      workshop={workshop}
    />
  );
}
