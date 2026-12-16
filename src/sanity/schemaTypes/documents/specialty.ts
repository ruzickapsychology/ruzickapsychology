import { TagIcon } from "@sanity/icons";
import { defineArrayMember, defineField, defineType } from "sanity";

export const specialty = defineType({
  name: "specialty",
  title: "Therapy Specialty",
  type: "document",
  icon: TagIcon,
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "summary",
      title: "Short summary",
      description:
        "Used for compact specialty cards on the Home page and as the opening summary on the Specialties page.",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "pageStatus",
      title: "Detail page status",
      type: "string",
      description:
        "Published services receive a standalone, indexable page. Hub-only services appear only on the Specialties page.",
      options: {
        list: [
          { title: "Hub only", value: "hubOnly" },
          { title: "Published detail page", value: "published" },
        ],
        layout: "radio",
      },
      initialValue: "hubOnly",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "pageHeading",
      title: "Detail page heading",
      type: "string",
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" && !value
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "intro",
      title: "Detail page introduction",
      type: "text",
      rows: 4,
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" && !value
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "overview",
      title: "Overview",
      type: "simplePortableText",
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" &&
          (!Array.isArray(value) || value.length === 0)
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "commonConcerns",
      title: "Common reasons people reach out",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [defineArrayMember({ type: "string" })],
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" &&
          (!Array.isArray(value) || value.length < 3)
            ? "Add at least three concerns for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "approachHeading",
      title: "Approach heading",
      type: "string",
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" && !value
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "approachBody",
      title: "Approach",
      type: "simplePortableText",
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" &&
          (!Array.isArray(value) || value.length === 0)
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "whatToExpect",
      title: "What sessions can involve",
      type: "simplePortableText",
      hidden: ({ document }) => document?.pageStatus !== "published",
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" &&
          (!Array.isArray(value) || value.length === 0)
            ? "Required for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "faqs",
      title: "Service FAQs",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [defineArrayMember({ type: "faqItem" })],
      validation: (rule) =>
        rule.custom((value, context) =>
          context.document?.pageStatus === "published" &&
          (!Array.isArray(value) || value.length < 3)
            ? "Add at least three FAQs for a published detail page."
            : true,
        ),
    }),
    defineField({
      name: "upcomingSessions",
      title: "Upcoming dated sessions",
      description:
        "Real scheduled dates only, such as workshop meetings. Past dates hide automatically.",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [
        defineArrayMember({
          type: "object",
          name: "upcomingSession",
          fields: [
            defineField({
              name: "startsAt",
              title: "Starts",
              type: "datetime",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "endsAt",
              title: "Ends",
              type: "datetime",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "priceUsd",
              title: "Price in US dollars",
              type: "number",
            }),
            defineField({
              name: "title",
              title: "Theme",
              description:
                "Optional. The session's theme, shown with its date (workshop pages).",
              type: "string",
            }),
            defineField({
              name: "summary",
              title: "Theme summary",
              description: "Optional. One or two sentences about this session.",
              type: "text",
              rows: 3,
            }),
          ],
          preview: { select: { title: "startsAt", subtitle: "title" } },
        }),
      ],
    }),
    defineField({
      name: "curriculum",
      title: "Workshop curriculum",
      description:
        "Workshop pages only: the sessions held so far, in order. Each one stands alone.",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [
        defineArrayMember({
          type: "object",
          name: "curriculumSession",
          fields: [
            defineField({
              name: "title",
              title: "Session title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "summary",
              title: "What couples practice",
              type: "text",
              rows: 4,
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: "title", subtitle: "summary" } },
        }),
      ],
    }),
    defineField({
      name: "relatedPosts",
      title: "Related blog posts",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [defineArrayMember({ type: "reference", to: [{ type: "post" }] })],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "sources",
      title: "Research sources",
      description:
        "Primary research or authoritative clinical sources supporting substantive claims on this page.",
      type: "array",
      hidden: ({ document }) => document?.pageStatus !== "published",
      of: [
        defineArrayMember({
          type: "object",
          name: "researchSource",
          fields: [
            defineField({
              name: "title",
              title: "Source title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "citation",
              title: "Citation",
              type: "text",
              rows: 2,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "url",
              title: "Source URL",
              type: "url",
              validation: (rule) => rule.required().uri({ scheme: ["https"] }),
            }),
          ],
          preview: {
            select: { title: "title", subtitle: "citation" },
          },
        }),
      ],
    }),
    defineField({
      name: "details",
      title: "Specialties-page details (Deprecated)",
      description:
        "This content has moved to Overview. It remains visible temporarily so production content can be migrated safely.",
      type: "array",
      of: [defineArrayMember({ type: "text", rows: 5 })],
      deprecated: { reason: "Use the Overview field instead." },
      readOnly: true,
      hidden: ({ value }) => value === undefined,
      initialValue: undefined,
    }),
    defineField({
      name: "order",
      title: "Order",
      type: "number",
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: "active",
      title: "Active",
      type: "boolean",
      initialValue: true,
    }),
  ],
  orderings: [
    {
      title: "Display order",
      name: "displayOrder",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title", subtitle: "summary" },
  },
});
