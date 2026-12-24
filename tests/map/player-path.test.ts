import { describe, expect, it } from "vitest";

import { extendPath, type PathStep, type PathStretch } from "@/components/features/map/lib/player-path.ts";

const OVERWORLD = "minecraft:overworld";
const at = (x: number, z: number, dimension = OVERWORLD): PathStep => ({ x, z, dimension });
const walk = (...steps: (PathStep | null)[]) => steps.reduce<PathStretch[]>(extendPath, []);

describe("extendPath", () => {
    it("joins positions and ignores standing still", () => {
        expect(walk(at(0, 0), at(5, 0), at(5, 0), at(5, 8))).toEqual([{ dimension: OVERWORLD, points: [[0, 0], [5, 0], [5, 8]] }]);
    });

    it("doesn't draw a line across a teleport", () => {
        expect(walk(at(0, 0), at(1000, 0), at(1005, 0)).map(({ points }) => points.length)).toEqual([1, 2]);
    });

    it("starts again in another dimension", () => {
        const path = walk(at(80, 0), at(10, 0, "minecraft:nether"), at(80, 5));
        expect(path.map(({ dimension }) => dimension)).toEqual([OVERWORLD, "minecraft:nether", OVERWORLD]);
    });

    it("breaks while they're offline, even if they come back close by", () => {
        expect(walk(at(0, 0), null, null, at(3, 0), at(6, 0)).map(({ points }) => points)).toEqual([[[0, 0]], [[3, 0], [6, 0]]]);
    });

    it("forgets the oldest steps of a very long walk", () => {
        const long: PathStretch[] = [{ dimension: OVERWORLD, points: Array.from({ length: 8000 }, (_, x) => [x, 0]) }];
        const [{ points }] = extendPath(long, at(8000, 0));
        expect([points.length, points[0], points.at(-1)]).toEqual([8000, [1, 0], [8000, 0]]);
    });
});
