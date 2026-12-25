import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    forgetWikiFilters,
    isFiltered,
    parseWikiView,
    rememberWikiView,
    restoredView,
    viewSort,
    withSort,
} from "@/components/features/wiki/lib/wiki-view.ts";

beforeEach(() => {
    const saved = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
        getItem: (key: string) => saved.get(key) ?? null,
        setItem: (key: string, value: string) => saved.set(key, value),
    });
});

describe("parseWikiView", () => {
    it("leaves out defaults and nonsense", () => {
        expect(parseWikiView({ category: "all", query: " ", sortBy: "views", status: "lost", tags: [] })).toEqual({});
        expect(parseWikiView({ sortBy: "updated_at", sortOrder: "desc" })).toEqual({});
    });

    it("reads a number as a search and a single tag as a list", () => {
        expect(parseWikiView({ query: 2025, tags: "Items" })).toEqual({ query: "2025", tags: ["Items"] });
    });

    it("shows projects for a status", () => {
        expect(parseWikiView({ status: "ongoing" })).toEqual({ category: "projects", status: "ongoing" });
    });
});

describe("the order", () => {
    it("is recently updated unless chosen otherwise", () => {
        expect(viewSort({})).toBe("updated");
        expect(viewSort({ sortBy: "created_at", sortOrder: "asc" })).toBe("oldest");
        expect(viewSort({ sortBy: "created_at" })).toBe("newest");
    });

    it("leaves the address when it is the default again", () => {
        const view = withSort({ category: "lore" }, "title");
        expect(view).toEqual({ category: "lore", sortBy: "title", sortOrder: "asc" });
        expect(withSort(view, "updated")).toEqual({ category: "lore" });
    });

    it("isn't a filter", () => {
        expect(isFiltered({ sortBy: "title" })).toBe(false);
        expect(isFiltered({ tags: ["Items"] })).toBe(true);
    });
});

describe("coming back to the wiki", () => {
    const last = { category: "guides", query: "end", sortBy: "title", sortOrder: "asc" } as const;

    it("has nothing to restore the first time", () => {
        expect(restoredView({})).toBeNull();
    });

    it("restores the last view on a plain link, once", () => {
        rememberWikiView(last);
        expect(restoredView({})).toEqual(last);
        expect(restoredView(last)).toBeNull();
    });

    it("shows just the category of a link to one, in the chosen order", () => {
        rememberWikiView(last);
        const restored = restoredView({ category: "lore" });
        expect(restored).toEqual({ category: "lore", sortBy: "title", sortOrder: "asc" });
        expect(restoredView(restored!)).toBeNull();
    });

    it("keeps only the order after asking for all pages", () => {
        rememberWikiView(last);
        forgetWikiFilters();
        expect(restoredView({})).toEqual({ sortBy: "title", sortOrder: "asc" });
        rememberWikiView({ category: "lore" });
        forgetWikiFilters();
        expect(restoredView({})).toBeNull();
    });

    it("works without storage", () => {
        vi.stubGlobal("sessionStorage", undefined);
        rememberWikiView(last);
        expect(restoredView({})).toBeNull();
    });
});
