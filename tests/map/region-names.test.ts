import { describe, expect, it } from "vitest";

import { crowdedNames, layOutName } from "@/components/features/map/lib/region-names";
import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { shapeRegions } from "@/components/features/map/lib/regions";

const layOut = (scale: number, isGathered = false) => layOutName("Aerondite", 1200, scale, isGathered, () => 0.75);

describe("layOutName", () => {
    it("gets larger and fainter while zooming in", () => {
        const [far, near] = [layOut(0.125)!, layOut(0.5)!];
        expect(near.size).toBeGreaterThan(far.size);
        expect(near.opacity).toBeLessThan(far.opacity);
    });

    it("puts the letters side by side around the middle, without gaps or overlaps", () => {
        for (const scale of [0.125, 0.25, 0.5]) {
            const { width, letters } = layOut(scale)!;
            expect(width).toBeLessThanOrEqual(1200 * scale);
            for (const [i, { x, width: letterWidth }] of letters.slice(1).entries()) {
                expect(x - letters[i].x).toBeCloseTo((letterWidth + letters[i].width) / 2);
            }
            expect(letters[0].x).toBeCloseTo(-letters[8].x);
        }
    });

    it("is gone from about zoom 0.35, however large the region is", () => {
        expect(layOut(2 ** 0.2)).not.toBeNull();
        expect(layOut(2 ** 0.35)).toBeNull();
        expect(layOutName("Aerondite", 300, 2 ** 0.35, false, () => 0.75)).toBeNull();
    });

    it("stays longer on a small region, which only appears up close", () => {
        const small = (scale: number) => layOutName("Mill", 150, scale, false, () => 0.75, 1, 150);
        expect(small(2)).not.toBeNull();
        expect(small(4)).toBeNull();
    });

    it("leaves out what can't be read, unless pins are gathered in it", () => {
        expect(layOut(1 / 32)).toBeNull();
        expect(layOut(1 / 32, true)!.size).toBe(12);
    });

    it("is easy to read as soon as it's drawn", () => {
        for (let scale = 1 / 32; scale < 0.5; scale *= 1.1) {
            const layout = layOut(scale);
            if (layout) expect(layout.size).toBeGreaterThanOrEqual(14);
        }
    });

    it("follows the size it was set to, and hides at 0", () => {
        const sized = (size: number) => layOutName("Aerondite", 1200, 0.25, true, () => 0.75, size);
        expect(sized(2)!.size).toBeCloseTo(sized(1)!.size * 2);
        expect(sized(0)).toBeNull();
    });
});

describe("crowdedNames", () => {
    const regions = shapeRegions(MAP_REGIONS, []);
    const sizeOf = () => ({ width: 90, height: 12 });

    it("keeps every name when there's room", () => {
        expect(crowdedNames(regions, [], 1, sizeOf).size).toBe(0);
    });

    it("keeps the names of the largest regions when there isn't", () => {
        const crowded = crowdedNames(regions, [], 32, sizeOf);
        const largest = [...regions].sort((a, b) => b.name.width - a.name.width)[0];
        expect(crowded.size).toBeGreaterThan(0);
        expect(crowded.size).toBeLessThan(regions.length);
        expect(crowded.has(largest.region.id)).toBe(false);
    });

    it("leaves out a name under a group of pins", () => {
        const { region, name } = regions[0];
        expect([...crowdedNames(regions, [[name.x, name.z]], 1, sizeOf)]).toEqual([region.id]);
    });
});
