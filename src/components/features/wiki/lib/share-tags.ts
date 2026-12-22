/** What a shared link to a wiki page may show. */
export interface WikiShareInfo {
    title: string;
    summary: string | null;
    category: string;
    cover_image: string | null;
    updated_at: string;
}

/** The size of the picture drawn for a page without a cover. */
export const SHARE_IMAGE = { width: 1200, height: 630 };

const NAME = "Everthorn Chronicles";
const DESCRIPTION = "A community-made encyclopedia of Everthorn.";

/** The cover's full address, or null when it isn't one other sites can load. */
function coverUrl(cover: string | null, baseUrl: string): string | null {
    if (!cover) return null;
    try {
        const url = new URL(cover, baseUrl);
        return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
    } catch {
        return null;
    }
}

/**
 * The tags Discord and others read to preview a link to a wiki page. Without
 * `info` (a draft, or a page that couldn't be loaded) they describe the wiki.
 */
export function wikiShareTags(slug: string, info: WikiShareInfo | null | undefined, baseUrl: string) {
    const title = info?.title || NAME;
    const description = info?.summary?.trim() || DESCRIPTION;
    const cover = info && coverUrl(info.cover_image, baseUrl);
    // The version makes Discord and others fetch the picture again after an edit
    const drawn = info && !cover ? `${baseUrl}/api/image/wiki/${encodeURIComponent(slug)}?v=${Date.parse(info.updated_at)}` : null;
    const image = cover || drawn || `${baseUrl}/og/wiki.png`;
    const url = `${baseUrl}/wiki/${encodeURIComponent(slug)}`;

    return [
        ...(info ? [{ title: `${title} | Everthorn` }] : []),
        { name: "description", content: description },
        { property: "og:site_name", content: NAME },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:image:alt", content: title },
        ...(drawn
            ? [
                  { property: "og:image:width", content: String(SHARE_IMAGE.width) },
                  { property: "og:image:height", content: String(SHARE_IMAGE.height) },
              ]
            : []),
        { property: "og:url", content: url },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
        { name: "twitter:url", content: url },
    ];
}
