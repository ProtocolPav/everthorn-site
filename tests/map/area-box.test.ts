import { describe, expect, it } from "vitest";

import { boxBetween, boxSize, moveSides, sidesAt, sidesCursor } from "@/components/features/map/lib/area-box.ts";

const box = { west: -10, north: 20, east: 29, south: 59 };

describe("drawing an area", () => {
    it("takes two corners in any order", () => {
        expect(boxBetween([29.9, 20.1], [-9.5, 59.2])).toEqual(box);
        expect(boxSize(box)).toBe("40 × 40 blocks");
        expect(boxSize(boxBetween([5.2, 5.8], [5.2, 5.8]))).toBe("1 × 1 blocks");
    });

    it("grabs sides and corners, and leaves the inside to the map", () => {
        expect(sidesAt(box, [30, 40], 0.5)).toEqual({ x: "east", z: undefined });
        expect(sidesAt(box, [-10, 60], 0.5)).toEqual({ x: "west", z: "south" });
        expect(sidesAt(box, [10, 40], 0.5)).toBeNull();
        expect(sidesAt(box, [30, 90], 0.5)).toBeNull();
        expect(sidesCursor({ x: "east" })).toBe("ew-resize");
        expect(sidesCursor({ x: "west", z: "south" })).toBe("nesw-resize");
    });

    it("moves only what was grabbed, turns over, and keeps at least a block", () => {
        expect(moveSides(box, { x: "east" }, [50, 0])).toEqual({ ...box, east: 49 });
        expect(moveSides(box, { x: "east" }, [30, 0])).toEqual(box);
        expect(moveSides(box, { x: "east" }, [-20, 0])).toEqual({ ...box, west: -20, east: -11 });
        expect(moveSides(box, { z: "north" }, [0, 60])).toMatchObject({ north: 60, south: 60 });
    });
});
