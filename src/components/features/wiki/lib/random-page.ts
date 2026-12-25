/** How many list pages are asked for at the same time. */
const BATCH = 4;

/** Every slug in a list that is only given in pages and never says how many there are. */
export async function collectSlugs(
    fetchPage: (page: number) => Promise<{ slug: string }[]>,
    pageSize: number,
): Promise<string[]> {
    const slugs = new Set<string>();
    for (let first = 1; ; first += BATCH) {
        const pages = await Promise.all(Array.from({ length: BATCH }, (_, i) => fetchPage(first + i)));
        for (const { slug } of pages.flat()) slugs.add(slug);
        if (pages.some((page) => page.length < pageSize)) return [...slugs];
    }
}

/** A random slug, not the same one twice in a row. Null when there are none. */
export function pickRandomSlug(slugs: string[], previous: string | null, random: () => number = Math.random): string | null {
    const choices = slugs.length > 1 ? slugs.filter((slug) => slug !== previous) : slugs;
    return choices[Math.floor(random() * choices.length)] ?? null;
}
