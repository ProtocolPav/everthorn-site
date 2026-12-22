import { describe, expect, it } from "vitest";

import { cornersOf, pickRegion, ringOf, sameCorners } from "@/components/features/map/lib/region-shape";
import type { Region } from "@/components/features/map/types";

const square = (id: string, x: number): Region => ({ id, name: id, color: "#fff", polygon: [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]] });

describe("region corners", () => {
    it("survive a trip through a ring", () => {
        const { polygon } = square("a", 0);
        expect(sameCorners(cornersOf(ringOf(polygon)), polygon)).toBe(true);
    });

    it("land on whole blocks, and those on the same block become one", () => {
        expect(cornersOf([[0.2, 0], [10.4, 0], [10.3, 0.1], [5, 9.6], [0.2, 0]])).toEqual([[0, 0], [10, 0], [5, 10]]);
    });
});

describe("picking a region", () => {
    const regions = [square("a", 0), square("b", 5)];
    it("prefers the one being edited where they overlap", () => {
        expect(pickRegion([7, 5], regions, "b")?.id).toBe("b");
        expect(pickRegion([7, 5], regions, null)?.id).toBe("a");
        expect(pickRegion([40, 5], regions, "b")).toBeUndefined();
    });
});
