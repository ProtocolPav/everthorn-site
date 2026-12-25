import { describe, expect, it } from "vitest";

import { planRoad, planTrail, positionOnRoad, readingPosition, THIN_ROAD, WIDE_ROAD } from "@/components/features/guidelines/lib/road-plan.ts";

describe.each([
    ["wide", WIDE_ROAD],
    ["thin", THIN_ROAD],
])("planRoad, %s", (_, shape) => {
    const stops = [8, 40, 90];
    const { tiles, centers } = planRoad(120, stops, shape);
    const roadIn = (row: number) => tiles.filter(({ y, kind }) => y === row && kind === "road").map(({ x }) => x);

    it("stays inside the picture, on every row", () => {
        expect(centers).toHaveLength(120);
        for (const { x } of tiles) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThan(shape.columns);
        }
    });

    it("is one road without gaps", () => {
        for (let row = 1; row < centers.length; row++) {
            expect(roadIn(row).length).toBeGreaterThanOrEqual(shape.width);
            expect(Math.abs(centers[row] - centers[row - 1])).toBeLessThanOrEqual(1);
        }
    });

    it("turns off to the right edge at every stop, and only there", () => {
        const turnOffs = centers.map((_, row) => row).filter((row) => roadIn(row).includes(shape.columns - 1));
        expect(turnOffs).toEqual(stops.flatMap((stop) => Array.from({ length: shape.turnOff }, (_, row) => stop + row)));
    });

    it("has some grass beside the road, and never on it", () => {
        expect(tiles.some(({ kind }) => kind === "grass")).toBe(true);
        expect(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size).toBe(tiles.length);
    });

    it("is the same on every visit", () => {
        expect(planRoad(120, stops, shape)).toEqual({ tiles, centers });
    });
});

describe("planTrail", () => {
    it("is one line without gaps", () => {
        const tiles = planTrail(50);
        expect(tiles.map(({ x }) => x)).toEqual(Array.from({ length: 50 }, (_, x) => x));
        expect(tiles.every(({ y, kind }) => y === 0 && kind === "road")).toBe(true);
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
