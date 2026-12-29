/** A random slug, not the same one twice in a row. Null when there are none. */
export function pickRandomSlug(slugs: string[], previous: string | null, random: () => number = Math.random): string | null {
    const choices = slugs.length > 1 ? slugs.filter((slug) => slug !== previous) : slugs;
    return choices[Math.floor(random() * choices.length)] ?? null;
}
