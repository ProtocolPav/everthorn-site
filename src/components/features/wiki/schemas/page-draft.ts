import { z } from "zod";

export const TITLE_LIMIT = 80;
export const SUMMARY_LIMIT = 200;
export const MAX_TAGS = 8;

/** What a writer decides about a page, next to its text. */
export const pageDraftSchema = z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string(),
    tags: z.array(z.string()),
    cover_image: z.string().nullable(),
    locked: z.boolean(),
    /** Only a new page's link can be chosen. */
    slug: z.string(),
});

export type PageDraft = z.infer<typeof pageDraftSchema>;
