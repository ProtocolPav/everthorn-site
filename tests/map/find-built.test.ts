import { describe, expect, it } from "vitest";

import { blur, findBuilt, findLampSpots } from "@/components/features/map/scripts/find-built";

const SIDE = 128;
const GRASS = [90, 160, 60];

function picture(colourAt: (x: number, y: number) => number[] | undefined) {
    const data = new Uint8Array(SIDE * SIDE * 4);
    for (let i = 0; i < SIDE * SIDE; i++) data.set([...(colourAt(i % SIDE, Math.floor(i / SIDE)) ?? GRASS), 255], i * 4);
    return { width: SIDE, height: SIDE, data };
}
const inHouse = (x: number, y: number) => x >= 40 && x < 60 && y >= 40 && y < 60;

const CELL = 8;
const builtIn = (colourAt: (x: number, y: number) => number[] | undefined) => [...findBuilt(picture(colourAt), CELL)];
const total = (walls: number[]) => walls.reduce((sum, wall) => sum + wall, 0);

describe("findBuilt", () => {
    it("finds a house by its walls, and nothing around it", () => {
        const walls = builtIn((x, y) => (inHouse(x, y) ? [150, 90, 60] : undefined));
        expect(total(walls)).toBeGreaterThan(40);
        walls.forEach((wall, i) => {
            const [column, row] = [i % (SIDE / CELL), Math.floor(i / (SIDE / CELL))];
            if (Math.min(column, row) < 4 || Math.max(column, row) > 7) expect(wall).toBe(0);
        });
    });

    it("finds a dark roof over dark paving", () => {
        expect(total(builtIn((x, y) => (inHouse(x, y) ? [40, 40, 42] : [75, 75, 78])))).toBeGreaterThan(40);
    });

    it("isn't fooled by the thin lines on a hill, a shore or empty ground", () => {
        expect(total(builtIn((_, y) => (y % 6 === 0 ? [60, 107, 40] : undefined)))).toBe(0);
        expect(total(builtIn((_, y) => (y > 60 ? [40, 90, 200] : undefined)))).toBe(0);
        expect(total(builtIn(() => undefined))).toBe(0);
    });
});

describe("findBuilt by materials", () => {
    const patches = (colours: number[][]) => (x: number, y: number) => colours[(Math.floor(x / 3) + Math.floor(y / 3) * 2) % colours.length];

    it("finds a crowded street of stone, wood and brick", () => {
        const street = [[110, 110, 112], [150, 105, 60], [160, 60, 50], [190, 170, 120], [70, 60, 90]];
        expect(total(builtIn(patches(street)))).toBeGreaterThan(1000);
    });

    it("isn't fooled by a forest with many greens", () => {
        expect(total(builtIn(patches([[60, 120, 40], [30, 90, 30], [110, 150, 50], [50, 140, 80]])))).toBe(0);
    });
});

describe("findLampSpots", () => {
    const NONE = 64;
    const spotIn = (colourAt: (x: number, y: number) => number[] | undefined) => findLampSpots(picture(colourAt), CELL, NONE)[3 * (SIDE / CELL) + 2];

    it("picks open ground, and not a brighter flower", () => {
        // The cell from 16, 24: a path in its lower half, and a flower above it
        const spot = spotIn((x, y) => (y >= 28 ? [150, 130, 100] : x === 19 && y === 25 ? [250, 160, 220] : undefined));
        expect(Math.floor(spot / CELL)).toBeGreaterThanOrEqual(5);
        expect(spot).toBeLessThan(NONE);
    });

    it("finds none on grass, or on a roof with bright ridges", () => {
        expect(spotIn(() => undefined)).toBe(NONE);
        expect(spotIn((x) => (x % 3 ? [60, 50, 45] : [230, 220, 200]))).toBe(NONE);
    });
});

describe("blur", () => {
    it("spreads a value out without losing any of it", () => {
        const grid = new Float32Array(31 * 31);
        grid[15 * 31 + 15] = 100;
        const spread = blur(grid, 31, 2);
        expect(total([...spread])).toBeCloseTo(100, 1);
        expect(spread[15 * 31 + 15]).toBeLessThan(10);
        expect(spread[15 * 31 + 17]).toBeGreaterThan(0);
    });
});
