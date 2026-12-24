import { describe, expect, it } from "vitest";

import { FALLBACK_BORDER, borderRadius, keepInside } from "@/components/features/map/lib/world-border";

const world = { guild_id: 1, overworld_border: 3400, nether_border: 900, end_border: 6000 };

describe("world border", () => {
    it("has its own size in every dimension", () => {
        expect(borderRadius(world, "overworld")).toBe(3400);
        expect(borderRadius(world, "subway")).toBe(3400);
        expect(borderRadius(world, "nether")).toBe(900);
        expect(borderRadius(world, "the_end")).toBe(6000);
    });

    it("falls back when the API gives no size", () => {
        for (const layer of ["overworld", "subway", "nether", "the_end"]) expect(borderRadius(undefined, layer)).toBe(FALLBACK_BORDER);
        expect(borderRadius({ ...world, end_border: 0 }, "the_end")).toBe(FALLBACK_BORDER);
    });

    it("keeps the map inside a round border", () => {
        expect(keepInside([300, -400], 1000, 1, false)).toEqual([300, -400]);
        const [x, y] = keepInside([3000, -4000], 1000, 1, false);
        expect(x).toBeCloseTo(600);
        expect(y).toBeCloseTo(-800);
    });

    it("gives a little while the map moves, less and less", () => {
        const pulledOver = (distance: number) => keepInside([distance, 0], 1000, 1, true)[0] - 1000;
        expect(pulledOver(1050)).toBeGreaterThan(0);
        expect(pulledOver(1050)).toBeLessThan(50);
        expect(pulledOver(1100) - pulledOver(1050)).toBeLessThan(pulledOver(1050));
    });
});
