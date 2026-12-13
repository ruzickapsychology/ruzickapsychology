import fs from "node:fs";
import { getCliClient } from "sanity/cli";
import {
  assertReviewedPlan,
  buildMigrationPlan,
  type MigrationDocument,
  type MigrationPatch,
} from "./seo-migration-plan";

/**
 * 12 Dec 2026, approved fixes from the December blog-ideas review:
 * - siteSettings.areaServed also names the nearby towns the home and contact
 *   pages already list (PRACTICE_NEARBY), so the practice JSON-LD matches the
 *   visible text.
 * - /pricing says plainly that couples sessions are self-pay. The fact is
 *   already published in the marriage counseling FAQ and the fee cards; this
 *   only puts it next to the insurance note.
 *
 * Preview: --plan <fresh path>
 * Apply:   --plan <same path> --apply --backup <fresh path>
 */

const AREA_SERVED = [
  "Rochester, NY",
  "Brighton, NY",
  "Pittsford, NY",
  "Henrietta, NY",
  "Penfield, NY",
  "Monroe County, NY",
  "New York",
];

const COUPLES_KEY = "pricing-insurance-dec12-couples";
const AFTER_KEY = "pricing-insurance-nov-0";

const couplesBlock = {
  _key: COUPLES_KEY,
  _type: "block",
  style: "normal",
  markDefs: [],
  children: [
    {
      _key: `${COUPLES_KEY}-0`,
      _type: "span",
      marks: ["strong"],
      text: "Couples therapy cost:",
    },
    {
      _key: `${COUPLES_KEY}-1`,
      _type: "span",
      marks: [],
      text: " couples and Imago sessions are $275 for a 75-minute block and are self-pay, because my in-network coverage through Headway is for individual therapy only.",
    },
  ],
};

type Block = { _key: string; [key: string]: unknown };

function option(name: string) {
  const index = process.argv.indexOf(name);
  const value = index < 0 ? undefined : process.argv[index + 1];
  if (index >= 0 && (!value || value.startsWith("--")))
    throw new Error(`Missing value for ${name}`);
  return value;
}

function buildPatches(documents: MigrationDocument[]): MigrationPatch[] {
  const settings = documents.find((d) => d._id === "siteSettings");
  const pricing = documents.find((d) => d._id === "pricingPage");
  if (!settings || !pricing)
    throw new Error("Missing siteSettings or pricingPage");

  const insurance = pricing.insurance as { body?: Block[] } | undefined;
  const body = insurance?.body;
  if (!Array.isArray(body))
    throw new Error("pricingPage.insurance.body missing");
  const kept = body.filter((block) => block._key !== COUPLES_KEY);
  const at = kept.findIndex((block) => block._key === AFTER_KEY);
  if (at < 0) throw new Error(`Anchor block ${AFTER_KEY} not found`);
  const nextBody = [
    ...kept.slice(0, at + 1),
    couplesBlock,
    ...kept.slice(at + 1),
  ];

  return [
    { id: "siteSettings", values: { areaServed: AREA_SERVED } },
    { id: "pricingPage", values: { "insurance.body": nextBody } },
  ];
}

async function main() {
  const planPath = option("--plan");
  const backupPath = option("--backup");
  const apply = process.argv.includes("--apply");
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

  const ids = ["siteSettings", "pricingPage"];
  const documents = await client.fetch<MigrationDocument[]>("*[_id in $ids]", {
    ids: ids.flatMap((id) => [id, `drafts.${id}`]),
  });
  const drafts = documents.filter((d) => d._id.startsWith("drafts."));
  if (drafts.length)
    throw new Error(
      `Open drafts would hide or overwrite this change: ${drafts.map((d) => d._id).join(", ")}`,
    );

  const plan = buildMigrationPlan(
    { projectId, dataset, scope: "couples-fees-areas-dec12" },
    buildPatches(documents),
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
    tag: "couples-fees-areas-dec12",
  });
  process.stdout.write("Applied.\n");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Migration failed");
  process.exitCode = 1;
});
