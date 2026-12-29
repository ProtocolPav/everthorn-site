import { queryOptions } from "@tanstack/react-query";

import type { PageOut } from "@/api/nexuscore/model";
import { getListWikiPagesV1GuildsMeWikiGetQueryKey, listWikiPagesV1GuildsMeWikiGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";

/** Enough for the whole wiki in one request (130 pages at the end of 2026). */
const PAGE_SIZE = 200;

/** Everything in a list that is only given in parts and never says how long it is. */
export async function collectPages<T extends { slug: string }>(
    fetchPart: (part: number) => Promise<T[]>,
    partSize: number,
): Promise<T[]> {
    const pages = new Map<string, T>();
    for (let part = 1; ; part++) {
        const next = await fetchPart(part);
        for (const page of next) pages.set(page.slug, page);
        if (next.length < partSize) return [...pages.values()];
    }
}

/**
 * Every page of the wiki, or every draft. NexusCore can only search titles and
 * never counts, so the browser does both itself, which also makes filtering
 * instant. The key starts like the other lists', so saving a page refreshes it.
 */
export function wikiCatalogueQuery(published = true) {
    return queryOptions({
        queryKey: [...getListWikiPagesV1GuildsMeWikiGetQueryKey(), "catalogue", { published }],
        queryFn: () =>
            collectPages<PageOut>(
                (page) => listWikiPagesV1GuildsMeWikiGet({ published, sort_by: "created_at", sort_order: "asc", page, page_size: PAGE_SIZE }),
                PAGE_SIZE,
            ),
        staleTime: 5 * 60_000,
        gcTime: Infinity,
        retry: 1,
    });
}
