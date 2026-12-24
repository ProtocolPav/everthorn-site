import { describe, expect, it } from "vitest";

import { isRegionShown, scaleRegion } from "@/components/features/map/lib/region-scale";

const TOWN = { size: 230 ** 2, waits: true };
const COUNTY = { size: 500 ** 2, waits: true };
const KINGDOM = { size: 1400 * 750, waits: false };

describe("scaleRegion", () => {
    it("draws a region as it was set to be up close", () => {
        expect(scaleRegion(TOWN, 0.25)).toEqual({ size: 1, opacity: 1, fill: 1, growth: 1 });
    });

    it("gets lighter the further out it is, without jumps", () => {
        let last = scaleRegion(KINGDOM, 0.5);
        for (let resolution = 0.5; resolution <= 64; resolution *= 1.05) {
            const scale = scaleRegion(KINGDOM, resolution);
            expect(scale.size).toBeLessThanOrEqual(last.size);
            expect(last.size - scale.size).toBeLessThan(0.05);
            last = scale;
        }
        expect(last.size).toBeGreaterThan(0);
    });

    it("draws a small region lighter than a large one next to it", () => {
        expect(scaleRegion(TOWN, 4).size).toBeLessThan(scaleRegion(KINGDOM, 4).size);
    });

    it("draws a large region as it was set to be from quite far out", () => {
        expect(scaleRegion(KINGDOM, 4).size).toBe(1);
    });

    it("shows a region inside another once you're close, and a larger one sooner", () => {
        const shown = (region: typeof TOWN) => [4, 2, 1, 0.5].map((resolution) => isRegionShown(region, resolution));
        expect(shown(TOWN)).toEqual([false, false, true, true]);
        expect(shown(COUNTY)).toEqual([false, true, true, true]);
        expect(shown({ ...TOWN, waits: false })).toEqual([true, true, true, true]);
        expect(scaleRegion(TOWN, 4).opacity).toBe(0);
    });
});
