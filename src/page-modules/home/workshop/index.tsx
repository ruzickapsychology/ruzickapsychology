import type { Route } from "next";
import { ActionGroup } from "@/components/action-group";
import {
  ContentHeader,
  ContentHeaderActions,
  ContentHeaderDescription,
  ContentHeaderEyebrow,
  ContentHeaderTitle,
} from "@/components/content-header";
import { CtaLink } from "@/components/cta-link";
import { GridContainer } from "@/components/grid";
import { Section } from "@/components/section";
import { TextLink } from "@/components/text-link";
import { Text } from "@/components/typography";
import {
  WORKSHOP_HOME_COPY,
  WORKSHOP_PAGE_PATH,
  WORKSHOP_REQUEST_ID,
  workshopNextSessionLine,
} from "@/config/workshop";
import styles from "./styles.module.css";

/** Next workshop date, right under the hero. Hidden when no date is set. */
export function HomeWorkshop({
  sessions,
}: {
  sessions: Parameters<typeof workshopNextSessionLine>[0];
}) {
  const nextSession = workshopNextSessionLine(sessions);
  if (!nextSession) return null;

  return (
    <Section id="home-workshop" size="compact" tone="feature">
      <GridContainer size="xl">
        <ContentHeader gap="none" width="lg" className={styles.root}>
          <ContentHeaderEyebrow>
            {WORKSHOP_HOME_COPY.eyebrow}
          </ContentHeaderEyebrow>
          <ContentHeaderTitle>{WORKSHOP_HOME_COPY.title}</ContentHeaderTitle>
          <ContentHeaderDescription>
            {WORKSHOP_HOME_COPY.text}
          </ContentHeaderDescription>
          <Text className={styles.date}>{nextSession}</Text>
          <ContentHeaderActions>
            <ActionGroup align="center">
              <CtaLink
                href={`${WORKSHOP_PAGE_PATH}#${WORKSHOP_REQUEST_ID}` as Route}
                event="workshop_home_cta_click"
              >
                Request a place
              </CtaLink>
              <TextLink href={WORKSHOP_PAGE_PATH as Route}>
                See how it works
              </TextLink>
            </ActionGroup>
          </ContentHeaderActions>
        </ContentHeader>
      </GridContainer>
    </Section>
  );
}
