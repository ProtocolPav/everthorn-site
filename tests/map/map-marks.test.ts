import { describe, expect, it } from "vitest";

import { markedBlocks, marksAt, marksElsewhere, type MapMark } from "@/components/features/map/lib/map-marks.ts";

const OVERWORLD = "minecraft:overworld";
const mark = (id: string, x: number, z: number, tone: MapMark["tone"] = "grey", dimension = OVERWORLD): MapMark => ({
    id,
    coordinates: [x, 64, z],
    dimension,
    tone,
});
const marks = [mark("a", 0, 0), mark("b", 0, 0, "red"), mark("c", 0, 0, "violet"), mark("d", 8, 0), mark("e", 0, 0, "grey", "minecraft:nether")];

describe("marks on the map", () => {
    it("draws one square per block, in the tone that stands out", () => {
        expect(markedBlocks(marks, OVERWORLD)).toEqual([
            { x: 0, z: 0, tone: "red", ids: ["a", "b", "c"] },
            { x: 8, z: 0, tone: "grey", ids: ["d"] },
        ]);
    });

    it("picks everything around a click, more when zoomed out", () => {
        expect(marksAt(marks, OVERWORLD, [0.5, 0.5], 0.25)).toEqual(["a", "b", "c"]);
        expect(marksAt(marks, OVERWORLD, [0.5, 0.5], 1)).toEqual(["a", "b", "c", "d"]);
    });

    it("counts what's in the other dimensions", () => {
        expect(marksElsewhere(marks, OVERWORLD)).toEqual([{ dimension: "minecraft:nether", label: "Nether", count: 1 }]);
    });
});
