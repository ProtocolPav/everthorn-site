import { describe, expect, it, vi } from "vitest";

import { collectPages } from "@/components/features/wiki/lib/catalogue.ts";

/** A list of `total` pages, given out `size` at a time. */
function pagedList(total: number, size: number) {
    const all = Array.from({ length: total }, (_, i) => ({ slug: `page-${i}` }));
    return vi.fn(async (part: number) => all.slice((part - 1) * size, part * size));
}

describe("collectPages", () => {
    it("reads on until the list runs out", async () => {
        const pages = await collectPages(pagedList(47, 5), 5);
        expect(pages).toHaveLength(47);
        expect(pages.at(-1)?.slug).toBe("page-46");
    });

    it("asks once when everything fits, and stops when the last part is exactly full", async () => {
        const small = pagedList(4, 5);
        await collectPages(small, 5);
        expect(small).toHaveBeenCalledTimes(1);
        expect(await collectPages(pagedList(20, 5), 5)).toHaveLength(20);
    });

    it("keeps a page once when the list moves while it is read", async () => {
        const parts = [[{ slug: "a" }, { slug: "b" }], [{ slug: "b" }]];
        expect(await collectPages(async (part) => parts[part - 1], 2)).toEqual([{ slug: "a" }, { slug: "b" }]);
    });

    it("passes a failed request on", async () => {
        await expect(collectPages(() => Promise.reject(new Error("down")), 5)).rejects.toThrow("down");
    });
});
