import { describe, expect, it } from "vitest";

import { CELL, CELLS, DENSITY_SCALE, WORLD_START, gatherColours, gatherLight } from "@/components/features/map/lib/light-map.ts";

const evenly = (density: number) => {
    const values = new Uint8Array(CELLS * CELLS).fill(density * DENSITY_SCALE);
    return { wide: values, fine: values };
};
const cellOf = (block: number) => Math.floor((block - WORLD_START) / CELL);
const lightAt = (light: Float32Array, x: number, z: number) => light[cellOf(z) * CELLS + cellOf(x)];
const around = (light: Float32Array, x: number, z: number) =>
    Array.from({ length: 21 * 21 }, (_, i) => lightAt(light, x + ((i % 21) - 10) * CELL, z + (Math.floor(i / 21) - 10) * CELL));
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe("gatherLight", () => {
    it("lights every pin, even before it's known what's built", () => {
        const light = gatherLight(null, [[300, -200]]);
        expect(lightAt(light, 300, -200)).toBeGreaterThan(0.2);
        expect(lightAt(light, 600, -200)).toBe(0);
    });

    it("makes diamonds: diagonal blocks count double", () => {
        const light = gatherLight(null, [[300, -200]]);
        expect(lightAt(light, 300 + 2 * CELL, -200 + 2 * CELL)).toBeCloseTo(lightAt(light, 300 + 4 * CELL, -200), 5);
        expect(lightAt(light, 300 + 3 * CELL, -200 + 3 * CELL)).toBe(0);
    });

    it("needs less proof near a pin than in the wild", () => {
        const light = gatherLight(evenly(4), [[300, -200]]);
        expect(mean(around(light, 300, -200))).toBeGreaterThan(0.1);
        expect(mean(around(light, 1200, 1200))).toBe(0);
    });

    it("lights a town without a pin, unevenly but always the same", () => {
        const town = around(gatherLight(evenly(9), []), 900, 900);
        expect(mean(town)).toBeGreaterThan(0.2);
        expect(Math.max(...town)).toBeLessThanOrEqual(1);
        expect(Math.max(...town) - Math.min(...town)).toBeGreaterThan(0.2);
        expect(around(gatherLight(evenly(9), []), 900, 900)).toEqual(town);
    });
});

describe("gatherColours", () => {
    it("gives each part of a town one clear colour", () => {
        const colours = gatherColours(evenly(9), [], { colours: [[255, 0, 0], [0, 0, 255]], patch: 8 });
        const [clear, all] = [0, 0].map(() => ({ count: 0 }));
        for (let i = 0; i < CELLS * CELLS; i++) {
            const [red, , blue] = colours.slice(i * 3, i * 3 + 3);
            if (red + blue === 0) continue;
            all.count++;
            if (Math.max(red, blue) > 200) clear.count++;
        }
        expect(clear.count / all.count).toBeGreaterThan(0.7);
    });
});
