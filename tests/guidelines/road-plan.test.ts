import { describe, expect, it } from "vitest";

import { planRoad, planTrail, positionOnRoad, readingPosition, ROAD_COLUMNS, ROAD_WIDTH, TRAIL_ROWS } from "@/components/features/guidelines/lib/road-plan.ts";

describe("planRoad", () => {
    const stops = [8, 40, 90];
    const { tiles, centers } = planRoad(120, stops);
    const roadIn = (row: number) => tiles.filter(({ y, kind }) => y === row && kind === "road").map(({ x }) => x);

    it("stays inside the picture, on every row", () => {
        expect(centers).toHaveLength(120);
        for (const { x } of tiles) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThan(ROAD_COLUMNS);
        }
    });

    it("is one road without gaps", () => {
        for (let row = 1; row < centers.length; row++) {
            expect(roadIn(row).length).toBeGreaterThanOrEqual(ROAD_WIDTH);
            expect(Math.abs(centers[row] - centers[row - 1])).toBeLessThanOrEqual(1);
        }
    });

    it("turns off to the right edge at every stop, and only there", () => {
        const turnOffs = centers.map((_, row) => row).filter((row) => roadIn(row).includes(ROAD_COLUMNS - 1));
        expect(turnOffs).toEqual(stops.flatMap((stop) => [stop, stop + 1]));
    });

    it("has grass along both sides, and never on the road", () => {
        for (let row = 0; row < centers.length; row++) {
            const [left, right] = [Math.min(...roadIn(row)), Math.max(...roadIn(row))];
            const grass = tiles.filter(({ y, kind }) => y === row && kind === "grass").map(({ x }) => x);
            expect(grass).toContain(left - 1);
            if (right < ROAD_COLUMNS - 1) expect(grass).toContain(right + 1);
        }
        expect(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size).toBe(tiles.length);
    });

    it("is the same on every visit", () => {
        expect(planRoad(120, stops)).toEqual({ tiles, centers });
    });
});

describe("planTrail", () => {
    const stops = [5, 20, 35];
    const tiles = planTrail(50, stops);

    it("is one straight road, as wide as it needs to be", () => {
        for (let x = 0; x < 50; x++) {
            const road = tiles.filter((tile) => tile.x === x && tile.kind === "road").map(({ y }) => y);
            expect(road).toEqual(expect.arrayContaining([2, 3, 4]));
        }
        expect(Math.max(...tiles.map(({ y }) => y))).toBe(TRAIL_ROWS - 1);
        expect(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size).toBe(tiles.length);
    });

    it("turns off to the top edge at every stop, and only there", () => {
        const turnOffs = tiles.filter(({ y, kind }) => y === 0 && kind === "road").map(({ x }) => x);
        expect(turnOffs).toEqual(stops.flatMap((stop) => [stop, stop + 1]));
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
