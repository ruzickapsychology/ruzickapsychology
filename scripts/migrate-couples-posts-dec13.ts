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
 * 13 Dec 2026: five couples blog posts, written from the December blog-ideas
 * review, fact-checked against their sources and approved by Dr. Ruzicka on a
 * private staging copy (user relay 13 Dec 2026). Content lives in
 * scripts/data/couples-posts-dec13.json; this script owns the Sanity change.
 *
 * - creates (or updates) post-<slug> for each post, with its research sources
 *   and the FAQ appended to the body under "Common questions";
 * - puts the new posts first in relatedPosts on the couples therapy, marriage
 *   counseling, Imago and Stronger Together pages (at most 3 cards each).
 *
 * The review stamp date comes from REVIEW_APPROVALS.couplesPostsDec13 in
 * src/config/review-dates.ts, so deploy that code before applying.
 *
 * Preview: --plan <fresh path>
 * Apply:   --plan <same path> --apply --backup <fresh path>
 */

type Post = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  faq: Array<{ q: string; a: string }>;
  sources: Array<{ title: string; citation: string; url: string }>;
};

type Block = {
  _type: string;
  _key: string;
  children?: Array<{ text: string; marks?: string[] }>;
  markDefs?: Array<{ _key: string; href?: string }>;
};

type Item = { _key: string; _ref?: string; [key: string]: unknown };

const posts: Post[] = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "scripts/data/couples-posts-dec13.json"),
    "utf8",
  ),
);

/** markdownToPortableText can leak a link mark past its text, so every link is checked. */
function assertLinks(markdown: string, blocks: Block[]) {
  const expected = [...markdown.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map(
    ([, text, href]) => `${text} -> ${href}`,
  );
  const actual = blocks.flatMap((block) =>
    (block.markDefs ?? []).map((definition) => {
      const text = (block.children ?? [])
        .filter((child) => child.marks?.includes(definition._key))
        .map((child) => child.text)
        .join("");
      return `${text} -> ${definition.href}`;
    }),
  );
  const known = new Set(["strong", "em"]);
  for (const block of blocks)
    for (const child of block.children ?? [])
      for (const mark of child.marks ?? [])
        if (
          !known.has(mark) &&
          !(block.markDefs ?? []).some((definition) => definition._key === mark)
        )
          throw new Error(`Dangling mark ${mark} in ${block._key}`);
  if (JSON.stringify(expected) !== JSON.stringify(actual))
    throw new Error(
      `Link conversion mismatch:\n${expected.join("\n")}\n---\n${actual.join("\n")}`,
    );
}

function bodyBlocks(post: Post) {
  const faq = post.faq.length
    ? `\n\n## Common questions\n\n${post.faq.map((item) => `### ${item.q}\n\n${item.a}`).join("\n\n")}`
    : "";
  const markdown = post.body.trim() + faq;
  const blocks = stableContentKeys(
    markdownToPortableText(markdown),
    `${post.slug}-body`,
  ) as Block[];
  assertLinks(markdown, blocks);
  return blocks;
}

/** Newest first on /blog: the first post in the file gets the latest time. */
const publishedAt = (index: number) =>
  new Date(Date.UTC(2026, 11, 13, 20 - index)).toISOString();

const postDocuments = posts.map((post, index) => ({
  _id: `post-${post.slug}`,
  _type: "post",
  title: post.title,
  slug: { _type: "slug", current: post.slug },
  publishedAt: publishedAt(index),
  excerpt: post.excerpt,
  body: bodyBlocks(post),
  sources: post.sources.map((source, i) => ({
    _key: `${post.slug}-source-${i}`,
    _type: "object",
    title: source.title,
    citation: source.citation,
    url: source.url,
  })),
}));

const RELATED: Record<string, string[]> = {
  "specialty-couples-counseling": [
    "does-couples-therapy-work",
    "attachment-styles-in-relationships",
    "mental-load-in-relationships",
  ],
  "specialty-marriage-counseling": [
    "does-couples-therapy-work",
    "how-to-communicate-with-your-partner",
  ],
  "specialty-imago-relationship-therapy": ["imago-dialogue-step-by-step"],
  "specialty-group-therapy": [
    "how-to-communicate-with-your-partner",
    "imago-dialogue-step-by-step",
  ],
};

function relatedPatch(document: MigrationDocument): MigrationPatch {
  const slugs = RELATED[document._id];
  if (!slugs) throw new Error(`Unexpected document ${document._id}`);
  const refs = slugs.map((slug) => ({
    _key: `related-dec13-${slug}`,
    _type: "reference",
    _ref: `post-${slug}`,
  }));
  const existing = ((document.relatedPosts as Item[] | undefined) ?? []).filter(
    (item) => !refs.some((ref) => ref._ref === item._ref),
  );
  return {
    id: document._id,
    values: { relatedPosts: [...refs, ...existing].slice(0, 3) },
  };
}

function option(name: string) {
  const index = process.argv.indexOf(name);
  const value = index < 0 ? undefined : process.argv[index + 1];
  if (index >= 0 && (!value || value.startsWith("--")))
    throw new Error(`Missing value for ${name}`);
  return value;
}

function contentValues(document: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(document).filter(([key]) => !key.startsWith("_")),
  );
}

async function main() {
  const planPath = option("--plan");
  const backupPath = option("--backup");
  const apply = process.argv.includes("--apply");
  if (!planPath || (apply && !backupPath))
    throw new Error(
      "Use --plan <fresh path>; applying also requires --backup <fresh path>.",
    );
  if (posts.length !== 5)
    throw new Error(`Expected 5 posts, got ${posts.length}`);
  const client = getCliClient({ apiVersion: "2026-06-24" }).withConfig({
    useCdn: false,
    perspective: "raw",
  });
  const { projectId, dataset } = client.config();
  if (!projectId || !dataset) throw new Error("Missing project/dataset");

  const ids = [
    ...postDocuments.map((document) => document._id),
    ...Object.keys(RELATED),
  ];
  const documents = await client.fetch<MigrationDocument[]>("*[_id in $ids]", {
    ids: ids.flatMap((id) => [id, `drafts.${id}`]),
  });
  const drafts = documents.filter((d) => d._id.startsWith("drafts."));
  if (drafts.length)
    throw new Error(
      `Open drafts would hide or overwrite this change: ${drafts.map((d) => d._id).join(", ")}`,
    );
  for (const id of Object.keys(RELATED))
    if (!documents.some((d) => d._id === id))
      throw new Error(`Missing published document: ${id}`);

  const creates = postDocuments.filter(
    (document) => !documents.some((item) => item._id === document._id),
  );
  const patches: MigrationPatch[] = [
    ...postDocuments
      .filter((document) => documents.some((item) => item._id === document._id))
      .map((document) => ({
        id: document._id,
        values: contentValues(document),
      })),
    ...documents.filter((document) => RELATED[document._id]).map(relatedPatch),
  ];

  const plan = {
    ...buildMigrationPlan(
      { projectId, dataset, scope: "couples-posts-dec13" },
      patches,
      documents,
    ),
    creates,
  };
  process.stdout.write(
    [
      ...plan.creates.map((document) => `create ${document._id}`),
      ...plan.changes.map(
        (change) =>
          `patch ${change.id}: ${change.fields.map((field) => field.path).join(", ")}`,
      ),
    ].join("\n") + "\n",
  );
  if (!apply) {
    fs.writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`, {
      flag: "wx",
      mode: 0o600,
    });
    return;
  }
  assertReviewedPlan(JSON.parse(fs.readFileSync(planPath, "utf8")), plan);
  if (!plan.changes.length && !plan.creates.length) return;
  fs.writeFileSync(
    backupPath!,
    `${JSON.stringify({ plan, documents }, null, 2)}\n`,
    { flag: "wx", mode: 0o600 },
  );
  let transaction = client.transaction();
  for (const document of plan.creates)
    transaction = transaction.create(
      document as { _id: string; _type: string },
    );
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
  await transaction.commit({ visibility: "sync", tag: "couples-posts-dec13" });
  process.stdout.write("Applied.\n");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Migration failed");
  process.exitCode = 1;
});
