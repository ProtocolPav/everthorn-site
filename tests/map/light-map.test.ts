import { describe, expect, it } from "vitest";

import { CELL, CELLS, DENSITY_SCALE, NO_SPOT, findTowns, gatherLight, lampLight, placeLamps, type Lamp } from "@/components/features/map/lib/light-map";

const evenly = (density: number, spot = 0) => {
    const values = new Uint8Array(CELLS * CELLS).fill(density * DENSITY_SCALE);
    return { wide: values, fine: values, spots: new Uint8Array(CELLS * CELLS).fill(spot) };
};
const lampsOf = (density: number, builds: number[][], spot = 0) => {
    const map = evenly(density, spot);
    return placeLamps(map, findTowns(map, builds), builds);
};
const around = (lamps: Lamp[], x: number, z: number) => lamps.filter((lamp) => Math.hypot(lamp.x - x, lamp.z - z) < 80);

describe("lamps", () => {
    it("light every pin, even before it's known what's built", () => {
        expect(placeLamps(null, null, [[300, -200]])).toMatchObject([{ x: 300, z: -200 }]);
    });

    it("need less proof near a pin than in the wild", () => {
        const lamps = lampsOf(4, [[300, -200]]);
        expect(around(lamps, 300, -200).length).toBeGreaterThan(20);
        expect(around(lamps, 1200, 1200)).toEqual([]);
    });

    it("fill a town without a pin, unevenly but always the same", () => {
        const town = around(lampsOf(9, []), 900, 900);
        const strengths = town.map(({ strength }) => strength);
        expect(town.length).toBeGreaterThan(20);
        expect(Math.max(...strengths) - Math.min(...strengths)).toBeGreaterThan(0.3);
        expect(around(lampsOf(9, []), 900, 900)).toEqual(town);
    });

    it("stand on the spot the map gives them", () => {
        const [column, row] = [5, 3];
        const inCell = (block: number) => ((block % CELL) + CELL) % CELL;
        const spots = new Set(lampsOf(9, [], row * CELL + column).map(({ x, z }) => `${inCell(x)}, ${inCell(z)}`));
        expect([...spots]).toEqual([`${column + 0.5}, ${row + 0.5}`]);
    });

    it("only give light where there's no open ground", () => {
        expect(lampsOf(9, []).some(({ isPoint }) => isPoint)).toBe(true);
        expect(lampsOf(9, [], NO_SPOT).some(({ isPoint }) => isPoint)).toBe(false);
    });

    it("gather: a crowd lights up more than its lamps would one by one", () => {
        const lamp = { ...placeLamps(null, null, [[4, 4]])[0], strength: 0.5 };
        const middle = (count: number) => Math.max(...gatherLight(Array.from({ length: count }, () => lamp)).slice(CELLS * 280, CELLS * 296));
        expect(middle(4)).toBeGreaterThan(middle(1) * 4);
        expect(middle(40)).toBeLessThanOrEqual(1);
    });

    it("go on one by one, and are all on at night", () => {
        const wakes = [0, 0.5, 1].map((wake) => ({ wakes: wake }));
        expect(wakes.map((lamp) => lampLight(lamp, 0))).toEqual([0, 0, 0]);
        expect(wakes.map((lamp) => lampLight(lamp, 1))).toEqual([1, 1, 1]);
        expect(lampLight(wakes[0], 0.4)).toBeGreaterThan(lampLight(wakes[1], 0.4));
    });
});
