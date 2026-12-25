const same = (tag: string) => tag.trim().toLowerCase();

/**
 * The tags to offer while someone types, best first: the ones that start with
 * it, then the ones with a later word that does. Without anything typed, the
 * first of all of them.
 */
export function suggestTags(typed: string, suggestions: string[], chosen: string[], limit = 8): string[] {
    const query = same(typed);
    const taken = new Set(chosen.map(same));
    const open = suggestions.filter((tag) => !taken.has(same(tag)));
    if (!query) return open.slice(0, limit);

    const starts = open.filter((tag) => same(tag).startsWith(query));
    const contains = open.filter((tag) => !same(tag).startsWith(query) && same(tag).split(/[\s-]+/).some((word) => word.startsWith(query)));
    return [...starts, ...contains].slice(0, limit);
}

/** A typed tag, spelled the way a known one already is. */
export function knownSpelling(typed: string, suggestions: string[]): string {
    return suggestions.find((tag) => same(tag) === same(typed)) ?? typed.trim();
}
