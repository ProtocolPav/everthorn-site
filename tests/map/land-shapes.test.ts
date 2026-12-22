import { describe, expect, it } from "vitest";

import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { roomForName, smooth, wander } from "@/components/features/map/lib/land-shapes";

const SQUARE: [number, number][] = [[0, 0], [600, 0], [600, 600], [0, 600]];

describe("wander", () => {
    it("wanders, but stays near the outline", () => {
        const border = wander(SQUARE);
        expect(border.length).toBeGreaterThan(100);
        const strays = border.map(([x, z]) => Math.min(...[x, z, 600 - x, 600 - z].map(Math.abs)));
        expect(Math.max(...strays)).toBeGreaterThan(20);
        for (const [x, z] of border) {
            expect(Math.min(x, z)).toBeGreaterThan(-70);
            expect(Math.max(x, z)).toBeLessThan(670);
        }
    });

    it("gives the same border every time", () => {
        expect(wander(SQUARE)).toEqual(wander(SQUARE));
    });
});

describe("smooth", () => {
    it("keeps the ends of an open line where they are", () => {
        const line = smooth([[0, 0], [10, 0], [10, 10]]);
        expect(line[0]).toEqual([0, 0]);
        expect(line.at(-1)).toEqual([10, 10]);
    });
});

describe("roomForName", () => {
    it("finds room for a name inside every region", () => {
        for (const { name, polygon } of MAP_REGIONS) {
            const border = wander(polygon);
            const spot = roomForName(border, name.length, []);
            const xs = border.map(([x]) => x);
            expect(spot.width, name).toBeGreaterThan((Math.max(...xs) - Math.min(...xs)) / 4);
        }
    });

    it("keeps away from pins", () => {
        const pins = [[260, 300], [340, 300], [300, 290]];
        expect(roomForName(SQUARE, 9, []).z).toBe(300);
        expect(Math.abs(roomForName(SQUARE, 9, pins).z - 300)).toBeGreaterThan(60);
    });
});
