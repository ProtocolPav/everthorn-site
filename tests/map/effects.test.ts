import { describe, expect, it } from "vitest";

import { fragmentShader } from "@/components/features/map/core/atmosphere-shader.ts";
import { LapCounter } from "@/components/features/map/core/laps.ts";
import { EFFECT_IDS, effectOf, isTimeFor, seenFrom } from "@/components/features/map/lib/effects.ts";
import { SHEET, SPRITE, drawSheet } from "@/components/features/map/lib/sprites.ts";

const SIGHT = { center: [100, 200], reach: [500, 300], townAt: (x: number) => (x > 100 ? 1 : 0) };

describe("effects", () => {
    it("are only part of the shader while they can be seen", () => {
        const plain = fragmentShader([]);
        expect(plain).not.toContain("uAmount");
        for (const id of EFFECT_IDS) {
            const code = fragmentShader([id]);
            expect(code.length, id).toBeGreaterThan(plain.length);
            // Every bracket is closed, or the whole sky would be gone
            for (const [open, close] of ["()", "{}", "[]"]) expect(code.split(open).length, id).toBe(code.split(close).length);
        }
    });

    it("can be tried out at a time and zoom where they're seen", () => {
        for (const id of EFFECT_IDS) {
            const { tryAt, zoom } = effectOf(id);
            expect(isTimeFor(id, tryAt), id).toBe(true);
            expect(seenFrom(id, zoom ? (Math.max(zoom[0], 0.1) + Math.min(zoom[1], 8)) / 2 : 1), id).toBeGreaterThan(0.5);
        }
    });

    it("come back in view, and in a town if they belong there", () => {
        const laps = new LapCounter();
        const id = EFFECT_IDS.find((one) => effectOf(one).laps?.slots === 2)!;
        laps.advance([id], 0.1, SIGHT);
        const [x, z, age, , , , waiting] = laps.of(id);
        expect(Math.abs(x - 100)).toBeLessThanOrEqual(500);
        expect(Math.abs(z - 200)).toBeLessThanOrEqual(300);
        expect(age).toBeCloseTo(0.1);
        expect(waiting).toBeLessThan(0);
        for (let i = 0; i < 1000; i++) laps.advance([id], 0.1, SIGHT);
        expect(laps.of(id)[2]).toBeLessThan(effectOf(id).laps!.seconds);
        laps.advance([], 0.1, SIGHT);
        expect(laps.of(id)).toEqual([]);
    });

    it("have sprites that fit on their sheet", () => {
        const { width, height, pixels } = drawSheet();
        expect([width, height]).toEqual([SHEET * SPRITE, SPRITE]);
        expect(pixels.some((value) => value > 0)).toBe(true);
    });
});
