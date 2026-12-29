import { describe, expect, it } from "vitest";

import { openSection, wikiSections } from "@/components/features/wiki/lib/sections.ts";

describe("wikiSections", () => {
    it("starts with the front page and all pages", () => {
        expect(wikiSections().slice(0, 2).map(({ slug, label }) => [slug, label])).toEqual([
            [undefined, "Featured"],
            ["all", "All"],
        ]);
    });

    it("lists the drafts only while they are open", () => {
        expect(wikiSections("lore").some(({ slug }) => slug === "drafts")).toBe(false);
        expect(wikiSections("drafts").at(-1)?.label).toBe("My Drafts");
    });
});

describe("openSection", () => {
    it("is the front page without a category", () => {
        expect(openSection().label).toBe("Featured");
    });

    it("names a category", () => {
        expect(openSection("projects").label).toBe("Projects");
        expect(openSection("drafts").label).toBe("My Drafts");
    });

    it("shows an unknown category by its name", () => {
        expect(openSection("recipes")).toMatchObject({ slug: "recipes", label: "recipes" });
    });
});
