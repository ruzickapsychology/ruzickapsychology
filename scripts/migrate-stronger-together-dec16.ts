import fs from "node:fs";
import path from "node:path";
import { markdownToPortableText } from "@portabletext/markdown";
import { getCliClient } from "sanity/cli";
import {
  assertReviewedPlan,
  buildMigrationPlan,
  stableContentKeys,
  type MigrationDocument,
  type MigrationPatch,
} from "./seo-migration-plan";

/**
 * 16 Dec 2026: Stronger Together page, from Dr. Ruzicka's answers of the same
 * day (plan to fill the workshop; she asked for a dedicated page and a simple
 * public request, with screening, consent and payment kept private).
 * Copy lives in scripts/data/stronger-together-dec16.json.
 *
 * Stages:
 * - dates: adds the February 5 and March 5, 2027 sessions she gave. Safe to
 *   apply on its own.
 * - page:  the new page copy, curriculum, session themes and FAQs. Needs the
 *   workshop page code deployed first, and her approval on staging.
 *
 * Preview: --stage <dates|page> --plan <fresh path>
 * Apply:   --stage <same> --plan <same path> --apply --backup <fresh path>
 * Staging: --emit <path> writes the page-stage values without Sanity.
 */

type Faq = { key: string; question: string; answer?: string; keep?: boolean };
type Session = {
  key: string;
  startsAt: string;
  endsAt: string;
  priceUsd: number;
  title?: string;
  summary?: string;
};
type Data = {
  summary: string;
  intro: string;
  overview: string;
  commonConcerns: string[];
  approachHeading: string;
  approachBody: string;
  whatToExpect: string;
  curriculum: Array<{ key: string; title: string; summary: string }>;
  sessions: Session[];
  faqs: Faq[];
};
type Item = { _key?: string; [key: string]: unknown };

const DOCUMENT_ID = "specialty-group-therapy";
const data = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "scripts/data/stronger-together-dec16.json"),
    "utf8",
  ),
) as Data;

function richText(markdown: string, prefix: string) {
  const blocks = stableContentKeys(
    markdownToPortableText(markdown),
    prefix,
  ) as Array<{ markDefs?: unknown[] }>;
  // This copy has no links; a markDef means the converter autolinked text.
  if (blocks.some((block) => block.markDefs?.length))
    throw new Error(`Unexpected link in ${prefix}`);
  return blocks;
}

function sessionItem(session: Session) {
  return {
    _key: session.key,
    _type: "upcomingSession",
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    priceUsd: session.priceUsd,
    ...(session.title ? { title: session.title } : {}),
    ...(session.summary ? { summary: session.summary } : {}),
  };
}

/** Existing sessions stay (past ones hide on their own); ours replace by key. */
function mergeSessions(existing: Item[], sessions: Session[], themes: boolean) {
  const ours = sessions.map((session) =>
    themes
      ? sessionItem(session)
      : sessionItem({ ...session, title: undefined, summary: undefined }),
  );
  const kept = existing.filter(
    (item) => !ours.some((session) => session._key === item._key),
  );
  return [...kept, ...ours].sort((a, b) =>
    String(a.startsAt).localeCompare(String(b.startsAt)),
  );
}

function pageValues(existing: MigrationDocument | null) {
  const oldFaqs = (existing?.faqs as Item[] | undefined) ?? [];
  const faqs = data.faqs.map((faq) => {
    if (faq.keep) {
      const old = oldFaqs.find((item) => item._key === faq.key);
      if (!old && existing) throw new Error(`Missing FAQ ${faq.key}`);
      return old ?? { _key: faq.key, question: faq.question };
    }
    return {
      _key: faq.key,
      question: faq.question,
      answerRichText: richText(faq.answer!, `${faq.key}-answer`),
    };
  });
  return {
    summary: data.summary,
    intro: data.intro,
    overview: richText(data.overview, "stronger-together-dec16-overview"),
    commonConcerns: data.commonConcerns,
    approachHeading: data.approachHeading,
    approachBody: richText(
      data.approachBody,
      "stronger-together-dec16-approach",
    ),
    whatToExpect: richText(data.whatToExpect, "stronger-together-dec16-expect"),
    curriculum: data.curriculum.map((item) => ({
      _key: item.key,
      _type: "curriculumSession",
      title: item.title,
      summary: item.summary,
    })),
    upcomingSessions: mergeSessions(
      (existing?.upcomingSessions as Item[] | undefined) ?? [],
      data.sessions,
      true,
    ),
    faqs,
  };
}

function option(name: string) {
  const index = process.argv.indexOf(name);
  const value = index < 0 ? undefined : process.argv[index + 1];
  if (index >= 0 && (!value || value.startsWith("--")))
    throw new Error(`Missing value for ${name}`);
  return value;
}

async function main() {
  const emitPath = option("--emit");
  if (emitPath) {
    fs.writeFileSync(
      emitPath,
      `${JSON.stringify(pageValues(null), null, 2)}\n`,
    );
    return;
  }
  const stage = option("--stage");
  const planPath = option("--plan");
  const backupPath = option("--backup");
  const apply = process.argv.includes("--apply");
  if (stage !== "dates" && stage !== "page")
    throw new Error("Use --stage dates or --stage page.");
  if (!planPath || (apply && !backupPath))
    throw new Error(
      "Use --plan <fresh path>; applying also requires --backup <fresh path>.",
    );
  const client = getCliClient({ apiVersion: "2026-06-24" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  const { projectId, dataset } = client.config();
  if (!projectId || !dataset) throw new Error("Missing project/dataset");

  const documents = await client.fetch<MigrationDocument[]>("*[_id in $ids]", {
    ids: [DOCUMENT_ID, `drafts.${DOCUMENT_ID}`],
  });
  const drafts = documents.filter((d) => d._id.startsWith("drafts."));
  if (drafts.length)
    throw new Error(
      `Open drafts would hide or overwrite this change: ${drafts.map((d) => d._id).join(", ")}`,
    );
  const document = documents.find((d) => d._id === DOCUMENT_ID);
  if (!document) throw new Error(`Missing ${DOCUMENT_ID}`);

  const values =
    stage === "dates"
      ? {
          upcomingSessions: mergeSessions(
            (document.upcomingSessions as Item[] | undefined) ?? [],
            data.sessions.filter(
              (session) => session.key !== "session-2027-01-08",
            ),
            false,
          ),
        }
      : pageValues(document);
  const patches: MigrationPatch[] = [{ id: DOCUMENT_ID, values }];
  const plan = buildMigrationPlan(
    { projectId, dataset, scope: `stronger-together-dec16-${stage}` },
    patches,
    documents,
  );
  process.stdout.write(
    plan.changes
      .map(
        (change) =>
          `patch ${change.id}: ${change.fields.map((field) => field.path).join(", ")}`,
      )
      .join("\n") + "\n",
  );
  if (!apply) {
    fs.writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`, {
      flag: "wx",
      mode: 0o600,
    });
    return;
  }
  assertReviewedPlan(JSON.parse(fs.readFileSync(planPath, "utf8")), plan);
  if (!plan.changes.length) return;
  fs.writeFileSync(
    backupPath!,
    `${JSON.stringify({ plan, documents }, null, 2)}\n`,
    { flag: "wx", mode: 0o600 },
  );
  let transaction = client.transaction();
  for (const change of plan.changes)
    transaction = transaction.patch(change.id, (patch) =>
      patch
        .ifRevisionId(change.revision)
        .set(
          Object.fromEntries(
            change.fields.map((field) => [field.path, field.after]),
          ),
        ),
    );
  await transaction.commit({
    visibility: "sync",
    tag: `stronger-together-dec16-${stage}`,
  });
  process.stdout.write("Applied.\n");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Migration failed");
  process.exitCode = 1;
});
