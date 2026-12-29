/** A page link while it is being typed: only the characters a link can have, so a trailing dash may stay for now. */
export function typedSlug(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f'’`]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "-")
        .replace(/^-/, "");
}

/** The page link for a title: "Caedarn's Keep" becomes "caedarns-keep". */
export function slugify(value: string): string {
    return typedSlug(value).replace(/-$/, "");
}

/** Another link to try when one is taken: "the-keep" gives "the-keep-2", and "the-keep-2" gives "the-keep-3". */
export function nextSlug(slug: string): string {
    const [, base, number] = /^(.*?)(?:-(\d{1,2}))?$/.exec(slug)!;
    return `${base}-${number ? Number(number) + 1 : 2}`;
}
