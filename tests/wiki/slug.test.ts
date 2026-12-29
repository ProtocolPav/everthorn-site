import { describe, expect, it } from "vitest";

import { nextSlug, slugify, typedSlug } from "@/components/features/wiki/lib/slug.ts";

describe("slugify", () => {
    it.each([
        ["Caedarn's Keep", "caedarns-keep"],
        ["  The Café – Part 2!  ", "the-cafe-part-2"],
        ["the_altar", "the_altar"],
        ["???", ""],
    ])("%s", (title, slug) => {
        expect(slugify(title)).toBe(slug);
    });

    it("lets a dash stand while someone is still typing", () => {
        expect(typedSlug("the-")).toBe("the-");
    });
});

describe("nextSlug", () => {
    it("counts up", () => {
        expect(nextSlug("the-keep")).toBe("the-keep-2");
        expect(nextSlug("the-keep-2")).toBe("the-keep-3");
    });

    it("doesn't take a year for a counter", () => {
        expect(nextSlug("christmas-2026")).toBe("christmas-2026-2");
    });
});
