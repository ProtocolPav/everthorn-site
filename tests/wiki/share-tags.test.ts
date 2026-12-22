import { describe, expect, it } from "vitest";

import { wikiShareTags } from "@/components/features/wiki/lib/share-tags.ts";

const BASE = "https://everthorn.net";
const page = { title: "Whoopee Cushion", summary: "An April Fools update.", category: "guides", cover_image: "https://cdn.everthorn.net/wiki/a.jpg", updated_at: "2026-08-29T10:00:00Z" };

/** The content of one tag, by its name or property. */
function tag(tags: ReturnType<typeof wikiShareTags>, key: string) {
    const found = tags.find((t) => ("name" in t && t.name === key) || ("property" in t && t.property === key));
    return found && "content" in found ? found.content : undefined;
}

describe("wikiShareTags", () => {
    it("shows the page's own title, summary and cover", () => {
        const tags = wikiShareTags("april-fools-2025", page, BASE);
        expect(tags).toContainEqual({ title: "Whoopee Cushion | Everthorn" });
        for (const site of ["og", "twitter"]) {
            expect(tag(tags, `${site}:title`)).toBe(page.title);
            expect(tag(tags, `${site}:description`)).toBe(page.summary);
            expect(tag(tags, `${site}:image`)).toBe(page.cover_image);
            expect(tag(tags, `${site}:url`)).toBe(`${BASE}/wiki/april-fools-2025`);
        }
    });

    it("describes the wiki when there is nothing to show", () => {
        const tags = wikiShareTags("secret-draft", null, BASE);
        expect(tag(tags, "og:title")).toBe("Everthorn Chronicles");
        expect(tag(tags, "og:image")).toBe(`${BASE}/og/wiki.png`);
        expect(tags.some((t) => "title" in t)).toBe(false);
    });

    it("has a picture drawn for a page without a cover, a new one after each edit", () => {
        const tags = wikiShareTags("a", { ...page, summary: "  ", cover_image: null }, BASE);
        expect(tag(tags, "og:title")).toBe(page.title);
        expect(tag(tags, "og:description")).toBe("A community-made encyclopedia of Everthorn.");
        expect(tag(tags, "og:image")).toBe(`${BASE}/api/image/wiki/a?v=${Date.parse(page.updated_at)}`);
        expect(tag(tags, "og:image:width")).toBe("1200");
    });

    it("always gives a full image address, and only a web one", () => {
        const image = (cover_image: string) => tag(wikiShareTags("a", { ...page, cover_image }, BASE), "og:image");
        expect(image("/landing/spawn.png")).toBe(`${BASE}/landing/spawn.png`);
        expect(image("data:image/png;base64,AAAA")).toContain(`${BASE}/api/image/wiki/a`);
    });
});
