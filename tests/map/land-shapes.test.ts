import { describe, expect, it } from "vitest";

import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { roomsForName, wander } from "@/components/features/map/lib/land-shapes";
import type { Corner } from "@/components/features/map/types";

const SQUARE: Corner[] = [[0, 0], [600, 0], [600, 600], [0, 600]];
const LAND = [{ outline: SQUARE, holes: [] }];

describe("wander", () => {
    const strayOf = (reach: number) =>
        Math.max(...wander(SQUARE, () => reach).map(([x, z]) => Math.min(...[x, z, 600 - x, 600 - z].map(Math.abs))));

    it("goes through every corner", () => {
        for (const { outline } of MAP_REGIONS.flatMap(({ parts }) => parts)) {
            const border = wander(outline, () => 16);
            for (const corner of outline) expect(border).toContainEqual(corner);
        }
    });

    it("strays as far as it's told, and no further", () => {
        expect(strayOf(16)).toBeGreaterThan(2);
        expect(strayOf(16)).toBeLessThanOrEqual(16);
        expect(strayOf(48)).toBeGreaterThan(strayOf(16) * 2);
        expect(wander(SQUARE, () => 0)).toEqual(SQUARE);
    });

    it("draws a shared side the same from both regions", () => {
        const [there, back] = [wander([[0, 0], [300, 120]], () => 16), wander([[300, 120], [0, 0]], () => 16)];
        const half = there.length / 2;
        const onTheWayBack = back.slice(0, half).reverse();
        there.slice(1, half).forEach(([x, z], i) => {
            expect(onTheWayBack[i][0]).toBeCloseTo(x);
            expect(onTheWayBack[i][1]).toBeCloseTo(z);
        });
    });
});

describe("roomsForName", () => {
    it("finds room for a name inside every region", () => {
        for (const { name, parts } of MAP_REGIONS) {
            const [spot] = roomsForName(parts, name.length, []);
            const xs = parts[0].outline.map(([x]) => x);
            expect(spot.width, name).toBeGreaterThan((Math.max(...xs) - Math.min(...xs)) / 4);
        }
    });

    it("stays large and in the middle, however many pins there are", () => {
        const pins = Array.from({ length: 12 }, (_, i) => [180 + i * 20, 290 + (i % 3) * 10]);
        const [without, among] = [roomsForName(LAND, 9, [])[0], roomsForName(LAND, 9, pins)[0]];
        expect(without.z).toBe(300);
        expect(among.width).toBeGreaterThan(without.width * 0.85);
        expect(Math.abs(among.z - 300)).toBeLessThan(200);
    });

    it("keeps out of holes and the regions inside it", () => {
        const middle: Corner[] = [[150, 200], [450, 200], [450, 400], [150, 400]];
        const isOnMiddle = ({ x, z, width }: { x: number; z: number; width: number }) =>
            z > 200 && z < 400 && x + width * 0.35 > 150 && x - width * 0.35 < 450;
        for (const spot of [...roomsForName([{ outline: SQUARE, holes: [middle] }], 9, []), ...roomsForName(LAND, 9, [], [{ outline: middle, holes: [] }])]) {
            expect(isOnMiddle(spot)).toBe(false);
        }
    });

    it("still finds room when a region inside it takes all of it", () => {
        expect(roomsForName(LAND, 9, [], LAND)[0].width).toBeGreaterThan(100);
    });

    it("suggests a few spots that are well apart", () => {
        const spots = roomsForName(LAND, 9, []);
        expect(spots.length).toBeGreaterThan(1);
        for (const [i, { x, z }] of spots.entries()) {
            for (const other of spots.slice(i + 1)) expect(Math.hypot(other.x - x, other.z - z)).toBeGreaterThan(100);
        }
    });
});
