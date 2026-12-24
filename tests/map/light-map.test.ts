import { describe, expect, it } from "vitest";

import { CELL, CELLS, DENSITY_SCALE, WORLD_START, lightUp } from "@/components/features/map/lib/light-map";

const cellAt = (x: number, z: number) => Math.floor((z - WORLD_START) / CELL) * CELLS + Math.floor((x - WORLD_START) / CELL);
const evenly = (density: number) => {
    const values = new Uint8Array(CELLS * CELLS).fill(density * DENSITY_SCALE);
    return { wide: values, fine: values };
};

describe("lightUp", () => {
    it("lights every pin, even before it knows what's built", () => {
        const light = lightUp(null, [[300, -200]]);
        expect(light[cellAt(300, -200)]).toBeGreaterThan(0.3);
        expect(light[cellAt(500, -200)]).toBe(0);
    });

    /** The lights in a square of 40 by 40 cells around a spot. */
    const around = (light: Float32Array, x: number, z: number) =>
        Array.from({ length: 1600 }, (_, i) => light[cellAt(x + ((i % 40) - 20) * CELL, z + (Math.floor(i / 40) - 20) * CELL)]);

    it("needs less proof near a pin than in the wild", () => {
        const light = lightUp(evenly(4), [[300, -200]]);
        expect(Math.max(...around(light, 300, -200))).toBeGreaterThan(0.5);
        expect(Math.max(...around(light, 1200, 1200))).toBe(0);
    });

    it("lights a town without a pin too", () => {
        expect(Math.min(...around(lightUp(evenly(9), []), 900, 900))).toBeGreaterThan(0.1);
    });

    it("lights a town in patches, the same ones every time", () => {
        const town = around(lightUp(evenly(9), []), 900, 900);
        expect(Math.max(...town)).toBeGreaterThan(0.75);
        expect(Math.min(...town)).toBeLessThan(0.4);
        expect(around(lightUp(evenly(9), []), 900, 900)).toEqual(town);
    });
});
