import { describe, expect, it } from "vitest";

import { findClimate, groundOf, isBlossom } from "@/components/features/map/scripts/find-climate.ts";

const SNOW = [240, 245, 250, 255];
const SAND = [219, 207, 163, 255];
const GRASS = [90, 140, 60, 255];
const SEA = [30, 80, 200, 255];
const PINK = [226, 160, 190, 255];
const NOTHING = [0, 0, 0, 0];

const SIDE = 96;

/** A square world with a colour for every pixel, and the climate at its cells of 1 pixel. */
function climateOf(colourAt: (x: number, y: number) => number[]) {
    const data = new Uint8Array(SIDE * SIDE * 4);
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) data.set(colourAt(x, y), (y * SIDE + x) * 4);
    const climate = findClimate({ width: SIDE, height: SIDE, data }, 1);
    return (x: number, y: number) => ({ cold: climate.cold[y * SIDE + x], dry: climate.dry[y * SIDE + x], water: climate.water[y * SIDE + x], blossom: climate.blossom[y * SIDE + x] });
}

describe("find climate", () => {
    it("knows the ground by its colour", () => {
        const kinds = [SNOW, SAND, GRASS, SEA, NOTHING].map(([r, g, b, a]) => groundOf(r, g, b, a));
        expect(kinds).toEqual(["cold", "dry", "other", "water", "unknown"]);
    });

    it("tells snow, desert and rain apart", () => {
        const at = climateOf((x) => (x < 32 ? SNOW : x < 64 ? GRASS : SAND));
        expect(at(8, 48)).toMatchObject({ cold: 1, dry: 0 });
        expect(at(48, 48)).toMatchObject({ cold: 0, dry: 0 });
        expect(at(88, 48)).toMatchObject({ cold: 0, dry: 1 });
    });

    it("ignores a beach or a small white building", () => {
        const at = climateOf((x, y) => (Math.abs(x - 48) < 2 && Math.abs(y - 48) < 2 ? SNOW : x === 20 ? SAND : GRASS));
        expect(at(48, 48).cold).toBe(0);
        expect(at(20, 48).dry).toBe(0);
    });

    it("lets a lake and unexplored land take after what's around them", () => {
        const at = climateOf((x, y) => (Math.abs(x - 48) < 3 && Math.abs(y - 48) < 3 ? SEA : x > 80 ? NOTHING : SAND));
        expect(at(48, 48)).toMatchObject({ dry: 1, water: 1 });
        expect(at(90, 48).dry).toBe(1);
    });

    it("finds cherry groves, but not a pink roof", () => {
        expect([PINK, GRASS, SAND, SNOW].map(([r, g, b, a]) => isBlossom(r, g, b, a))).toEqual([true, false, false, false]);
        const at = climateOf((x, y) => (x < 32 && (x + y) % 2 === 0) || (x === 64 && y === 64) ? PINK : GRASS);
        expect(at(12, 48).blossom).toBe(1);
        expect(at(64, 64).blossom).toBe(0);
    });
});
