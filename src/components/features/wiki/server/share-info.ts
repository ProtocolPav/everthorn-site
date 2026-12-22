import { createServerFn } from "@tanstack/react-start";

import type { PageOut } from "@/api/nexuscore/model";
import type { WikiShareInfo } from "@/components/features/wiki/lib/share-tags.ts";
import { getNexuscoreToken } from "@/lib/nexuscore-token.ts";

/** How long a page may wait for its preview before it is sent without one. */
const TIMEOUT_MS = 3000;

/**
 * What a shared link to a wiki page may show. Null for drafts, because anyone
 * can open a link's preview, and when the page is missing or the API is down:
 * a preview must never stop the page itself from loading.
 */
export async function loadWikiShareInfo(slug: string): Promise<WikiShareInfo | null> {
    try {
        const token = await getNexuscoreToken();
        const response = await fetch(
            `${import.meta.env.VITE_NEXUSCORE_API_URL}/v1/guilds/me/wiki/${encodeURIComponent(slug)}`,
            { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) },
        );
        if (!response.ok) return null;

        const page = (await response.json()) as PageOut;
        if (!page.published) return null;
        const { title, summary, category, cover_image, updated_at } = page;
        return { title, summary, category, cover_image, updated_at };
    } catch {
        return null;
    }
}

export const getWikiShareInfo = createServerFn({ method: "GET" })
    .inputValidator((slug: unknown) => {
        if (typeof slug !== "string" || !slug) throw new Error("A slug is needed");
        return slug;
    })
    .handler(({ data: slug }) => loadWikiShareInfo(slug));
