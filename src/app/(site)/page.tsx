import { notFound } from "next/navigation";
import { upcomingSessions } from "@/config/seo";
import { WORKSHOP_SERVICE_SLUG } from "@/config/workshop";
import {
  getAboutPage,
  getHomePage,
  getServicePage,
  getSiteSettings,
} from "@/data/cms";
import { HomePage } from "@/page-modules/home";

export default async function HomeRoute() {
  const [home, site, about, workshop] = await Promise.all([
    getHomePage(),
    getSiteSettings(),
    getAboutPage(),
    getServicePage(WORKSHOP_SERVICE_SLUG),
  ]);
  if (!home) notFound();

  return (
    <HomePage
      home={home}
      site={site}
      about={about}
      workshopSessions={workshop ? upcomingSessions(workshop) : []}
    />
  );
}
