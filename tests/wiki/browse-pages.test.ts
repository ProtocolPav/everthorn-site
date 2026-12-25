import { describe, expect, it } from "vitest";

import type { PageOut, StatusEnum } from "@/api/nexuscore/model";
import { browseWiki, frontPage, groupPages, periodLabel, searchPages } from "@/components/features/wiki/lib/browse-pages.ts";

function page(title: string, more: Partial<PageOut> = {}, status?: StatusEnum): PageOut {
    const author = { username: "scribe", gamertag: null, whitelist: null };
    return {
        slug: title,
        title,
        summary: null,
        category: status ? "projects" : "guides",
        tags: [],
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        author,
        project: status ? { status, owner: { ...author, whitelist: "Jackson lll" } } : null,
        ...more,
    } as PageOut;
}

const titles = (pages: PageOut[]) => pages.map((p) => p.title);

const wiki = [
    page("Caedarn's Keep", { summary: "The main castle at spawn", updated_at: "2026-12-25T10:00:00Z" }, "ongoing"),
    page("The Athenaeum", { summary: "Everthorn's grand library", updated_at: "2026-12-20T10:00:00Z" }, "completed"),
    page("The Altar", { tags: ["The End", "Technical"], updated_at: "2026-12-24T10:00:00Z" }),
    page("Bailefásann", { category: "lore", tags: ["the end "], updated_at: "2026-12-23T10:00:00Z", created_at: "2026-02-01T00:00:00Z" }),
];

describe("searchPages", () => {
    it("ignores accents and apostrophes", () => {
        expect(titles(searchPages(wiki, "caedarns keep"))).toEqual(["Caedarn's Keep"]);
        expect(titles(searchPages(wiki, "bailefasann"))).toEqual(["Bailefásann"]);
    });

    it("looks in summaries, tags and people", () => {
        expect(titles(searchPages(wiki, "grand library"))).toEqual(["The Athenaeum"]);
        expect(titles(searchPages(wiki, "technical"))).toEqual(["The Altar"]);
        expect(titles(searchPages(wiki, "jackson"))).toEqual(["Caedarn's Keep", "The Athenaeum"]);
    });

    it("puts pages named after it first", () => {
        const pages = [page("Quests", { summary: "Earn Nugs" }), page("Nugs")];
        expect(titles(searchPages(pages, "nugs"))).toEqual(["Nugs", "Quests"]);
    });

    it("forgives a typo only when nothing else fits", () => {
        expect(titles(searchPages(wiki, "athenaum"))).toEqual(["The Athenaeum"]);
        expect(searchPages(wiki, "dragon")).toEqual([]);
    });
});

describe("browseWiki", () => {
    it("starts with what was updated last", () => {
        expect(titles(browseWiki(wiki, {}).pages)).toEqual(["Caedarn's Keep", "The Altar", "Bailefásann", "The Athenaeum"]);
    });

    it("treats tags the same however they were typed, and counts them", () => {
        const { pages, tags } = browseWiki(wiki, { tags: ["The End"] });
        expect(titles(pages)).toEqual(["The Altar", "Bailefásann"]);
        expect(tags).toEqual([{ tag: "The End", count: 2 }, { tag: "Technical", count: 1 }]);
    });

    it("counts what each category would show", () => {
        const { categories } = browseWiki(wiki, { category: "lore", query: "the" });
        expect(categories).toMatchObject({ all: 4, projects: 2, guides: 1, lore: 1 });
    });

    it("filters projects by status", () => {
        const { pages, categories, statuses } = browseWiki(wiki, { category: "projects", status: "ongoing" });
        expect(titles(pages)).toEqual(["Caedarn's Keep"]);
        expect(statuses).toEqual({ ongoing: 1, completed: 1 });
        expect(categories.projects).toBe(2);
    });
});

describe("frontPage", () => {
    const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`;
    const pages = [
        ...Array.from({ length: 7 }, (_, i) => page(`Guide ${i}`, { cover_image: "cover.jpg", updated_at: at(20 - i) })),
        page("Plain", { category: "lore", updated_at: at(25) }),
        page("Keep", { cover_image: "cover.jpg", updated_at: at(1) }, "ongoing"),
    ];

    it("features the latest pages that have a picture", () => {
        expect(titles(frontPage(pages).featured)).toEqual(["Guide 0", "Guide 1", "Guide 2", "Guide 3", "Guide 4"]);
        expect(titles(frontPage([pages[7]]).featured)).toEqual(["Plain"]);
    });

    it("puts the rest on shelves, without repeating a page, and counts whole sections", () => {
        const { shelves } = frontPage(pages);
        expect(shelves.map((shelf) => [shelf.category, titles(shelf.pages), shelf.count])).toEqual([
            ["lore", ["Plain"], 1],
            ["guides", ["Guide 5", "Guide 6"], 7],
            ["projects", ["Keep"], 1],
        ]);
    });
});

describe("groupPages", () => {
    const now = new Date(2026, 11, 25, 12);

    it("names periods more broadly the longer ago they are", () => {
        const label = (year: number, month: number, day: number) => periodLabel(new Date(year, month - 1, day, 9), now);
        expect(label(2026, 12, 25)).toBe("Today");
        expect(label(2026, 12, 24)).toBe("Yesterday");
        expect(label(2026, 12, 20)).toBe("Earlier this week");
        expect(label(2026, 12, 7)).toBe("Earlier this month");
        expect(label(2026, 8, 31)).toBe("August");
        expect(label(2026, 2, 1)).toBe("Earlier in 2026");
        expect(label(2023, 4, 18)).toBe("2023");
        expect(periodLabel(new Date(2026, 11, 7), new Date(2027, 0, 20))).toBe("December 2026");
    });

    it("groups by the date that is sorted on", () => {
        const sorted = browseWiki(wiki, {}).pages;
        expect(groupPages(sorted, "updated", now).map((g) => [g.label, g.pages.length])).toEqual([
            ["Today", 1],
            ["Yesterday", 1],
            ["Earlier this week", 2],
        ]);
        expect(groupPages(sorted, "title", now)).toHaveLength(1);
        expect(groupPages([], "title", now)).toEqual([]);
    });
});
