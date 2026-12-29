import type { Value } from "platejs";
import { z } from "zod";

import { pageDraftSchema } from "@/components/features/wiki/schemas/page-draft.ts";

const keptWritingSchema = z.object({
    draft: pageDraftSchema,
    content: z.array(z.record(z.string(), z.unknown())).min(1),
    /** When the page it changes was last saved; null for a new page. */
    basedOn: z.string().nullable(),
    keptAt: z.number(),
});

/** Writing that isn't saved yet, kept in the browser so closing the tab doesn't lose it. */
export type KeptWriting = Omit<z.infer<typeof keptWritingSchema>, "content"> & { content: Value };

/** One place for new pages, and one for each existing page. */
const storageKey = (slug: string | null) => (slug ? `wiki-writing:page:${slug}` : "wiki-writing:new");

export function readKeptWriting(slug: string | null): KeptWriting | null {
    try {
        const saved = keptWritingSchema.safeParse(JSON.parse(localStorage.getItem(storageKey(slug)) ?? "null"));
        return saved.success ? (saved.data as KeptWriting) : null;
    } catch {
        return null;
    }
}

/** False when the browser has no room or doesn't allow it. */
export function keepWriting(slug: string | null, writing: KeptWriting): boolean {
    try {
        localStorage.setItem(storageKey(slug), JSON.stringify(writing));
        return true;
    } catch {
        return false;
    }
}

export function forgetWriting(slug: string | null): void {
    try {
        localStorage.removeItem(storageKey(slug));
    } catch {
        // Nothing was kept either.
    }
}
