import { describe, expect, it, vi } from "vitest";

import { collectSlugs, pickRandomSlug } from "@/components/features/wiki/lib/random-page.ts";

/** A list of `total` pages, given out `size` at a time. */
function pagedList(total: number, size: number) {
    const all = Array.from({ length: total }, (_, i) => ({ slug: `page-${i}` }));
    return vi.fn(async (page: number) => all.slice((page - 1) * size, page * size));
}

describe("collectSlugs", () => {
    it("reads on until the list runs out", async () => {
        const slugs = await collectSlugs(pagedList(47, 5), 5);
        expect(slugs).toHaveLength(47);
        expect(slugs.at(-1)).toBe("page-46");
    });

    it("stops when the last page is exactly full", async () => {
        const fetchPage = pagedList(20, 5);
        expect(await collectSlugs(fetchPage, 5)).toHaveLength(20);
        expect(fetchPage).toHaveBeenCalledTimes(8);
    });

    it("gives nothing for an empty wiki", async () => {
        expect(await collectSlugs(pagedList(0, 5), 5)).toEqual([]);
    });

    it("passes a failed request on", async () => {
        await expect(collectSlugs(() => Promise.reject(new Error("down")), 5)).rejects.toThrow("down");
    });
});

describe("pickRandomSlug", () => {
    it("can pick the first and the last", () => {
        expect(pickRandomSlug(["a", "b", "c"], null, () => 0)).toBe("a");
        expect(pickRandomSlug(["a", "b", "c"], null, () => 0.999)).toBe("c");
    });

    it("never picks the previous one again", () => {
        for (const roll of [0, 0.5, 0.999]) expect(pickRandomSlug(["a", "b", "c"], "b", () => roll)).not.toBe("b");
    });

    it("repeats the only page there is, and gives null when there are none", () => {
        expect(pickRandomSlug(["a"], "a")).toBe("a");
        expect(pickRandomSlug([], null)).toBeNull();
    });
});
