import { describe, expect, it } from "vitest";

import { NEW_REGION } from "@/components/features/map/config/region-looks";
import { addPart, canErase, cornersOf, cutHole, eraseAt, fromPolygons, isInParts, liesIn, pickRegion, sizeOf, toPolygons } from "@/components/features/map/lib/region-shape";
import type { Corner, Region } from "@/components/features/map/types";

const square = (x: number, z: number, size: number): Corner[] => [[x, z], [x + size, z], [x + size, z + size], [x, z + size]];
const LAND = [{ outline: square(0, 0, 100), holes: [] }];
const HOLED = cutHole(LAND, square(20, 20, 40))!;
const region = (id: string, x: number, size: number): Region => ({ ...NEW_REGION, id, name: id, color: "#fff", parts: [{ outline: square(x, 0, size), holes: [] }] });

describe("region corners", () => {
    it("survive a trip through OpenLayers, holes and separate parts included", () => {
        const parts = addPart(HOLED, square(200, 0, 10))!;
        expect(fromPolygons(toPolygons(parts))).toEqual(parts);
    });

    it("land on whole blocks, and those on the same block become one", () => {
        expect(cornersOf([[0.2, 0], [10.4, 0], [10.3, 0.1], [5, 9.6], [0.2, 0]])).toEqual([[0, 0], [10, 0], [5, 10]]);
    });
});

describe("holes", () => {
    it("aren't part of the region", () => {
        expect(isInParts([40, 40], HOLED)).toBe(false);
        expect(isInParts([10, 10], HOLED)).toBe(true);
        expect(sizeOf(HOLED)).toBe(100 * 100 - 40 * 40);
    });

    it("have to be inside one part, and apart from each other", () => {
        expect(cutHole(LAND, square(80, 80, 40))).toBeNull();
        expect(cutHole(LAND, square(200, 0, 10))).toBeNull();
        expect(cutHole(HOLED, square(50, 50, 40))).toBeNull();
        expect(cutHole(HOLED, square(10, 10, 60))).toBeNull();
        expect(cutHole(HOLED, square(20, 20, 40))).not.toBe(HOLED);
    });

    it("can touch the border and other holes", () => {
        expect(cutHole(LAND, square(0, 0, 20))).not.toBeNull();
        expect(cutHole(HOLED, square(60, 20, 20))).not.toBeNull();
    });

    it("can't cross the outline between its corners", () => {
        const horseshoe = [{ outline: [[0, 0], [100, 0], [100, 100], [70, 100], [70, 30], [30, 30], [30, 100], [0, 100]] as Corner[], holes: [] }];
        expect(cutHole(horseshoe, [[10, 60], [90, 60], [90, 80], [10, 80]])).toBeNull();
    });
});

describe("separate parts", () => {
    it("can be anywhere but on the rest", () => {
        expect(addPart(LAND, square(200, 0, 10))).toHaveLength(2);
        expect(addPart(LAND, square(100, 0, 10))).toHaveLength(2);
        expect(addPart(LAND, square(90, 0, 50))).toBeNull();
        expect(addPart(LAND, square(-10, -10, 200))).toBeNull();
    });

    it("can be an island in a hole", () => {
        const withIsland = addPart(HOLED, square(30, 30, 10))!;
        expect(isInParts([35, 35], withIsland)).toBe(true);
        expect(isInParts([25, 25], withIsland)).toBe(false);
        expect(eraseAt(withIsland, [35, 35])).toEqual(HOLED);
    });
});

describe("erasing", () => {
    it("fills holes and takes away parts, but never the last one", () => {
        expect(canErase(LAND)).toBe(false);
        expect(canErase(HOLED)).toBe(true);
        expect(eraseAt(HOLED, [40, 40])).toEqual(LAND);
        expect(eraseAt(HOLED, [10, 10])).toBeNull();
        expect(eraseAt(addPart(LAND, square(200, 0, 10))!, [205, 5])).toEqual(LAND);
        expect(eraseAt(LAND, [300, 300])).toBeNull();
    });
});

describe("regions inside regions", () => {
    it("know which one is inside the other", () => {
        expect(liesIn(region("town", 20, 10).parts, LAND)).toBe(true);
        expect(liesIn(LAND, region("town", 20, 10).parts)).toBe(false);
        expect(liesIn(region("next", 100, 50).parts, LAND)).toBe(false);
    });

    it("picks the innermost", () => {
        const regions = [region("kingdom", 0, 100), region("town", 20, 10)];
        expect(pickRegion([25, 5], regions)?.id).toBe("town");
        expect(pickRegion([50, 5], regions)?.id).toBe("kingdom");
        expect(pickRegion([400, 5], regions)).toBeUndefined();
    });
});
