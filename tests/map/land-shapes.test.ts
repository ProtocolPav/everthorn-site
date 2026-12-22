import { describe, expect, it } from "vitest";

import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { BORDER_WANDER, roomForName, wander } from "@/components/features/map/lib/land-shapes";

const SQUARE: [number, number][] = [[0, 0], [600, 0], [600, 600], [0, 600]];

describe("wander", () => {
    it("goes through every corner, and stays close in between", () => {
        for (const { polygon } of MAP_REGIONS) {
            const border = wander(polygon);
            for (const corner of polygon) expect(border).toContainEqual(corner);
        }
        const strays = wander(SQUARE).map(([x, z]) => Math.min(...[x, z, 600 - x, 600 - z].map(Math.abs)));
        expect(Math.max(...strays)).toBeGreaterThan(2);
        expect(Math.max(...strays)).toBeLessThanOrEqual(BORDER_WANDER);
    });

    it("draws a shared side the same from both regions", () => {
        const [there, back] = [wander([[0, 0], [300, 120]]), wander([[300, 120], [0, 0]])];
        const half = there.length / 2;
        const onTheWayBack = back.slice(0, half).reverse();
        there.slice(1, half).forEach(([x, z], i) => {
            expect(onTheWayBack[i][0]).toBeCloseTo(x);
            expect(onTheWayBack[i][1]).toBeCloseTo(z);
        });
    });

    it("can be turned off", () => {
        expect(wander(SQUARE, 0)).toEqual(SQUARE);
    });
});

describe("roomForName", () => {
    it("finds room for a name inside every region", () => {
        for (const { name, polygon } of MAP_REGIONS) {
            const spot = roomForName(polygon, name.length, []);
            const xs = polygon.map(([x]) => x);
            expect(spot.width, name).toBeGreaterThan((Math.max(...xs) - Math.min(...xs)) / 4);
        }
    });

    it("keeps away from pins", () => {
        const pins = [[260, 300], [340, 300], [300, 290]];
        expect(roomForName(SQUARE, 9, []).z).toBe(300);
        expect(Math.abs(roomForName(SQUARE, 9, pins).z - 300)).toBeGreaterThan(60);
    });
});
