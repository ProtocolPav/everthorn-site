import { describe, expect, it } from "vitest";

import { blur, findBuilt } from "@/components/features/map/scripts/find-built";

const SIDE = 128;
const GRASS = [90, 160, 60];

function picture(colourAt: (x: number, y: number) => number[] | undefined) {
    const data = new Uint8Array(SIDE * SIDE * 4);
    for (let i = 0; i < SIDE * SIDE; i++) data.set([...(colourAt(i % SIDE, Math.floor(i / SIDE)) ?? GRASS), 255], i * 4);
    return { width: SIDE, height: SIDE, data };
}
/** Always the same, but without any pattern, like leaves. */
const random = (x: number, y: number) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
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

    it("finds a building of the same sandstone as the desert, by its bright walls", () => {
        const isWall = (x: number, y: number) => inHouse(x, y) && !(x > 40 && x < 59 && y > 40 && y < 59);
        expect(total(builtIn((x, y) => (isWall(x, y) ? [250, 240, 200] : [190, 175, 135])))).toBeGreaterThan(40);
    });

    it("trusts long lines more than short ones", () => {
        const wall = (long: number) => total(builtIn((x, y) => (y >= 60 && y < 64 && x >= 40 && x < 40 + long ? [150, 90, 60] : undefined)));
        expect(wall(4)).toBe(0);
        expect(wall(32) / 32).toBeGreaterThan(wall(8) / 8);
    });

    it("isn't fooled by squares of snow on a frozen sea", () => {
        expect(total(builtIn((x, y) => (inHouse(x, y) ? [240, 250, 250] : [176, 205, 254])))).toBe(0);
    });

    it("isn't fooled by the lines on a hill, a shore or empty ground", () => {
        // They bend with the land
        expect(total(builtIn((x, y) => ((y + Math.floor(x / 5)) % 6 === 0 ? [60, 107, 40] : undefined)))).toBe(0);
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
        const greens = [[60, 120, 40], [30, 90, 30], [110, 150, 50], [50, 140, 80]];
        // Well below what counts as a town out in the wild
        const forest = total(builtIn((x, y) => greens[Math.floor(random(Math.floor(x / 2), Math.floor(y / 2)) * 4)]));
        expect(forest / (SIDE / CELL) ** 2).toBeLessThan(3);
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
