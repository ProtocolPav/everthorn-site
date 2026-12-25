import { describe, expect, it } from "vitest";

import type { PageOut } from "@/api/nexuscore/model";
import { featuredPages, wikiStats } from "@/components/features/wiki/lib/featured.ts";

const NOW = new Date("2026-12-25T12:00:00Z");
const at = (date: string) => `${date}T10:00:00Z`;

interface Details {
    created?: string;
    updated?: string;
    status?: string;
    completed?: string;
    category?: string;
    cover?: boolean;
    author?: number;
    editor?: number;
    version?: number;
}

function page(title: string, details: Details = {}): PageOut {
    const { created = "2026-01-01", updated = "2026-02-01", status, completed, cover = true, author = 1, editor = author, version = 1 } = details;
    return {
        slug: title,
        title,
        category: details.category ?? (status ? "projects" : "guides"),
        cover_image: cover ? "cover.jpg" : null,
        created_at: at(created),
        updated_at: at(updated),
        author: { thorny_id: author },
        project: status ? { status, completed_on: completed ?? null } : null,
        content: { version, edited_by: { thorny_id: editor } },
    } as PageOut;
}

const wiki = [
    page("Addon", { updated: "2026-12-25" }),
    page("Quests", { created: "2026-12-24", updated: "2026-12-24" }),
    page("Keep", { status: "ongoing", updated: "2026-12-20" }),
    page("Hub", { status: "completed", completed: "2026-01-05", updated: "2026-12-21" }),
    page("Square", { status: "completed", completed: "2026-10-20" }),
    page("Padova", { category: "lore" }),
    ...Array.from({ length: 12 }, (_, i) => page(`Guide ${i}`)),
];

const spots = (pages: PageOut[], now = NOW) => Object.fromEntries(featuredPages(pages, now).map((spot) => [spot.reason, spot.page.title]));

describe("featuredPages", () => {
    it("has a page for every reason", () => {
        expect(spots(wiki)).toMatchObject({ updated: "Addon", new: "Quests", building: "Keep", finished: "Square", story: "Padova" });
        expect(featuredPages(wiki, NOW)).toHaveLength(8);
    });

    it("never shows a page twice", () => {
        const slugs = featuredPages(wiki, NOW).map((spot) => spot.page.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    it("keeps its picks all day and changes them the next days", () => {
        expect(spots(wiki, new Date("2026-12-25T23:00:00Z"))).toEqual(spots(wiki));
        const week = Array.from({ length: 7 }, (_, i) => spots(wiki, new Date(NOW.getTime() + i * 86_400_000)).today);
        expect(new Set(week).size).toBeGreaterThan(1);
    });

    it("prefers a page with a cover, but does without", () => {
        expect(spots([page("Bare", { updated: "2026-12-25", cover: false }), page("Covered")]).updated).toBe("Covered");
        expect(spots([page("Bare", { cover: false })])).toEqual({ updated: "Bare" });
    });

    it("fills a spot that finds nothing with the next updated page", () => {
        const guides = Array.from({ length: 10 }, (_, i) => page(`Guide ${i}`));
        expect(featuredPages(guides, NOW)).toHaveLength(8);
    });
});

describe("wikiStats", () => {
    it("counts pages, writers and edits, and what happened lately", () => {
        const stats = wikiStats(
            [
                page("New", { created: "2026-12-20", updated: "2026-12-20", author: 1, version: 2 }),
                page("Edited", { updated: "2026-12-24", author: 2, editor: 3, version: 5 }),
                page("Old", { author: 4 }),
            ],
            NOW,
        );
        expect(stats).toMatchObject({ pages: 3, writers: 3, edits: 8, lately: { added: 1, updated: 1 } });
        expect(stats.lately.people.map((user) => user.thorny_id)).toEqual([3, 1]);
    });
});
