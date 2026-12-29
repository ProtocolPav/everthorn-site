import { describe, expect, it } from "vitest";

import { moveItem, tileSizes } from "@/components/editor/gallery.ts";

describe("tileSizes", () => {
    it.each([1, 2, 3, 4, 5, 6, 7, 8, 11, 13])("fills every row with %i pictures", (count) => {
        const sizes = tileSizes(count);
        for (const [key, columns] of [["wide", 6], ["narrow", 2]] as const) {
            let filled = 0;
            for (const size of sizes) {
                filled += size[key];
                expect(filled).toBeLessThanOrEqual(columns);
                if (filled === columns) filled = 0;
            }
            expect(filled).toBe(0);
        }
    });

    it("puts four pictures two by two", () => {
        expect(tileSizes(4).map(({ wide }) => wide)).toEqual([3, 3, 3, 3]);
    });
});

describe("moveItem", () => {
    it("moves an item without touching the list it came from", () => {
        const items = ["a", "b", "c"];
        expect(moveItem(items, 0, 2)).toEqual(["b", "c", "a"]);
        expect(moveItem(items, 2, 1)).toEqual(["a", "c", "b"]);
        expect(items).toEqual(["a", "b", "c"]);
    });
});
