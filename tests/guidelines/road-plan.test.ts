import { describe, expect, it } from "vitest";

import { LAND_WIDTH, planRoad, positionOnRoad, readingPosition, ROAD_WIDTH } from "@/components/features/guidelines/lib/road-plan.ts";

describe("planRoad", () => {
    const stops = [2, 6, 10, 14, 30];
    const { blocks, lefts } = planRoad(40, stops);
    const roadIn = (row: number) => blocks.filter(({ y, kind }) => y === row && kind === "road").map(({ x }) => x);

    it("stays on the land, on every row", () => {
        expect(lefts).toHaveLength(40);
        for (const { x } of blocks) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThan(LAND_WIDTH);
        }
    });

    it("winds, as one road without gaps", () => {
        expect(new Set(lefts).size).toBeGreaterThan(1);
        for (let row = 1; row < lefts.length; row++) {
            expect(roadIn(row).length).toBeGreaterThanOrEqual(ROAD_WIDTH);
            const shared = roadIn(row).filter((x) => roadIn(row - 1).includes(x));
            expect(shared.length).toBeGreaterThanOrEqual(ROAD_WIDTH);
        }
    });

    it("turns off to the right edge at every stop, and only there", () => {
        const turnOffs = lefts.map((_, row) => row).filter((row) => roadIn(row).includes(LAND_WIDTH - 1));
        expect(turnOffs).toEqual(stops);
    });

    it("has nothing growing on the road", () => {
        expect(blocks.some(({ plant }) => plant)).toBe(true);
        expect(blocks.filter(({ kind, plant }) => kind === "road" && plant)).toEqual([]);
    });

    it("is the same on every visit", () => {
        expect(planRoad(40, stops)).toEqual({ blocks, lefts });
    });
});

describe("readingPosition", () => {
    it("waits at the first chapter until the reader gets there", () => {
        expect(readingPosition([300, 900], 1500)).toBe(0);
    });

    it("says how far into a chapter the reader is", () => {
        expect(readingPosition([-900, -300, 300], 900)).toBe(1.5);
        expect(readingPosition([-900, -300], 300)).toBe(1.5);
    });

    it("stops at the end of the last chapter", () => {
        expect(readingPosition([-900, -500], -10)).toBe(2);
    });
});

describe("positionOnRoad", () => {
    it("is at a stop when a chapter starts, and between two halfway through it", () => {
        expect(positionOnRoad(1, [10, 30, 60], 80)).toBe(30);
        expect(positionOnRoad(1.5, [10, 30, 60], 80)).toBe(45);
    });

    it("goes on past the last stop, to the end of the road", () => {
        expect(positionOnRoad(2.5, [10, 30, 60], 80)).toBe(70);
        expect(positionOnRoad(3, [10, 30, 60], 80)).toBe(80);
    });
});
