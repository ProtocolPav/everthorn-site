import { describe, expect, it } from "vitest";

import { planGarden, THICKET, VINE_HEIGHT, type ClearArea } from "@/components/layout/footer/garden-plan.ts";

/** A footer whose text has this much room on both sides, all in garden pixels. */
function plan({ width, height = 130, margin }: { width: number; height?: number; margin: number }) {
    const clear: ClearArea[] = [
        { left: margin, right: width - margin, bottom: 36 },
        { left: margin, right: width / 2 - 30, bottom: 70 },
    ];
    return { clear, ...planGarden({ width, height, isSmall: width < 220, clear }, 30) };
}

const phone = { width: 195, height: 328, margin: 8 };
const laptop = { width: 377, margin: 28 };
const wide = { width: 550, margin: 114 };
const veryWide = { width: 730, margin: 205 };

describe("planGarden", () => {
    it("plants the same garden every time", () => {
        expect(plan(wide)).toEqual(plan(wide));
    });

    it.each([phone, laptop, wide, veryWide])("keeps vines out of the text at $width pixels", (size) => {
        const { vines, clear } = plan(size);
        for (const vine of vines) {
            for (const area of clear) {
                if (vine.x > area.left && vine.x < area.right) expect(vine.height).toBeLessThan(area.bottom);
            }
        }
    });

    it("keeps the flowers low on a phone, however tall the footer is", () => {
        const getTallest = (height: number) => Math.max(...plan({ ...phone, height }).vines.map((vine) => vine.height));
        expect(getTallest(328)).toBeLessThanOrEqual(VINE_HEIGHT.narrow);
        expect(getTallest(600)).toBe(getTallest(328));
    });

    it("grows tall at the sides of a wide screen", () => {
        const tallest = Math.max(...plan(wide).vines.map((vine) => vine.height));
        expect(tallest).toBeGreaterThan(VINE_HEIGHT.narrow * 1.4);
        expect(tallest).toBeLessThanOrEqual(VINE_HEIGHT.wide);
    });

    it("leaves more open space on wider screens instead of a bigger thicket", () => {
        for (const size of [wide, veryWide]) {
            const tall = plan(size).vines.filter((vine) => vine.x < size.margin && vine.height > 40);
            expect(tall.length).toBeGreaterThan(2);
            expect(tall.length).toBeLessThanOrEqual(THICKET.vines);
            expect(Math.max(...tall.map((vine) => vine.x))).toBeLessThanOrEqual(THICKET.width + 1);
        }
    });
});
