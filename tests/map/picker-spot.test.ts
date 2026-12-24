import { describe, expect, it } from "vitest";

import { areaAt, blockAt, edgeTowards, grabAt, nearestSpot, openingView, radiusTo, resizeCursor } from "@/components/features/map/lib/picker-spot.ts";

const area = { x: 100, z: -50, radius: 40 };

describe("picking a spot", () => {
    it("takes the block under the mouse, also west and north of spawn", () => {
        expect(blockAt([12.9, -0.1])).toEqual({ x: 12, z: -1 });
    });

    it("grabs the middle and the edge, and leaves the rest to the map", () => {
        expect(grabAt(area, [101, -49], 1)).toBe("middle");
        expect(grabAt(area, [140, -50], 1)).toBe("edge");
        expect(grabAt(area, [100, -90], 1)).toBe("edge");
        expect(grabAt(area, [120, -50], 1)).toBeNull();
        expect(grabAt(area, [170, -50], 1)).toBeNull();
    });

    it("only moves an area that's tiny on the screen", () => {
        expect(grabAt(area, [100.5, -49.5], 8)).toBe("middle");
        expect(grabAt(area, [140, -50], 8)).toBe("middle");
        expect(grabAt(area, [240, -50], 8)).toBeNull();
    });

    it("has no edge on a single block", () => {
        expect(grabAt({ ...area, radius: 0 }, [105, -50], 1)).toBe("middle");
        expect(grabAt({ ...area, radius: 0 }, [115, -50], 1)).toBeNull();
        expect(grabAt({ ...area, radius: 0 }, [115, -50], 1, true)).toBe("middle");
    });

    it("follows the pointer around the edge", () => {
        expect(edgeTowards(area, [100.5, 300])).toEqual([expect.closeTo(100.5), expect.closeTo(-9.5)]);
        const cursors = [[200, -49.5], [150, 0], [100.5, 50], [50, 0], [0, -49.5], [100.5, -150]].map((at) => resizeCursor(area, at));
        expect(cursors).toEqual(["ew-resize", "nwse-resize", "ns-resize", "nesw-resize", "ew-resize", "ns-resize"]);
    });

    it("never makes an area smaller than a block", () => {
        expect(radiusTo(area, [130.5, -49.5])).toBe(30);
        expect(radiusTo(area, [100.5, -49.5])).toBe(1);
    });
});

describe("clicking another spot", () => {
    const spots = [
        { id: "a", at: { x: 0, z: 0 }, dimension: "overworld" },
        { id: "b", at: { x: 8, z: 0 }, dimension: "overworld" },
        { id: "c", at: { x: 8, z: 0 }, dimension: "nether" },
        { id: "d", at: null, dimension: "overworld" },
    ];

    it("takes the nearest one in this dimension, except the active one", () => {
        expect(nearestSpot(spots, undefined, "overworld", [7, 0], 1)?.id).toBe("b");
        expect(nearestSpot(spots, "b", "overworld", [7, 0], 1)?.id).toBe("a");
        expect(nearestSpot(spots, undefined, "nether", [7, 0], 1)?.id).toBe("c");
        expect(nearestSpot(spots, undefined, "overworld", [40, 0], 1)).toBeNull();
    });
});

describe("clicking an area", () => {
    const spots = [
        { id: "large", at: { x: 0, z: 0 }, radius: 50, dimension: "overworld" },
        { id: "small", at: { x: 20, z: 0 }, radius: 10, dimension: "overworld" },
        { id: "block", at: { x: 20, z: 0 }, radius: null, dimension: "overworld" },
    ];

    it("takes the smallest one around it", () => {
        expect(areaAt(spots, "overworld", [22, 3])?.id).toBe("small");
        expect(areaAt(spots, "overworld", [-30, 0])?.id).toBe("large");
        expect(areaAt(spots, "overworld", [80, 0])).toBeNull();
        expect(areaAt(spots, "nether", [22, 3])).toBeNull();
    });
});

describe("where the picker opens", () => {
    it("shows the whole area", () => {
        expect(openingView(area, [])).toEqual({ x: 100, z: -50, zoom: 1 });
        expect(openingView({ ...area, radius: 400 }, []).zoom).toBe(-2);
    });

    it("opens around the quest's other spots before there is one", () => {
        const others = [
            { x: 0, z: 0, radius: 0 },
            { x: 900, z: 100, radius: 100 },
        ];
        expect(openingView(null, others)).toEqual({ x: 500, z: 100, zoom: -1 });
        expect(openingView(null, [others[0]])).toEqual({ x: 0, z: 0, zoom: 1 });
    });

    it("opens at spawn when there's nothing", () => {
        expect(openingView(null, [])).toEqual({ x: 0, z: 0, zoom: -1 });
    });
});
