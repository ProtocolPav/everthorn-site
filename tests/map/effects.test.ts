import { describe, expect, it } from "vitest";

import { fragmentShader } from "@/components/features/map/core/atmosphere-shader.ts";
import { LapCounter, type Sight } from "@/components/features/map/core/laps.ts";
import { EFFECTS, EFFECT_IDS, effectOf, isTimeFor, seenFrom } from "@/components/features/map/lib/effects.ts";
import { SHEET, SPRITE, drawSheet } from "@/components/features/map/lib/sprites.ts";

const SIGHT: Sight = { center: [100, 200], reach: [500, 300], resolution: 2, townAt: (x) => (x > 100 ? 1 : 0), radius: 3000, ticks: 0, pace: 0 };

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
        const id = "meteors";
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

    it("cross the world in the same place for everybody", () => {
        const { during, laps: { seconds } } = EFFECTS.giantCat;
        const at = (ticks: number, pace = 1) => {
            const laps = new LapCounter();
            laps.advance(["giantCat"], 0, { ...SIGHT, ticks, pace });
            return laps.of("giantCat");
        };
        const later = during[0] + 100 * 20;
        expect(at(later)).toEqual(at(later));
        expect(at(later)[2]).toBeCloseTo(100);
        // From one side to the other, and then it's gone until the next day
        expect(at(during[0])[0] * at(during[0] + (seconds - 1) * 20)[0]).toBeLessThan(0);
        expect(at(during[0] + (seconds + 1) * 20)[2]).toBe(-1);
    });

    it("keep up with a day that runs faster", () => {
        const laps = new LapCounter();
        const start = EFFECTS.sleigh.during[0];
        for (let i = 0; i <= 100; i++) laps.advance(["sleigh"], 0.1, { ...SIGHT, ticks: start + i * 0.1 * 20 * 8, pace: 8 });
        expect(Math.abs(laps.of("sleigh")[2] - 80)).toBeLessThan(2);
    });

    it("only ask for many frames while they move fast", () => {
        const laps = new LapCounter();
        laps.advance(["meteors"], 1, SIGHT);
        expect(laps.isFast("meteors")).toBe(true);
        for (let i = 0; i < 9; i++) laps.advance(["meteors"], 1, SIGHT);
        expect(laps.isFast("meteors")).toBe(false);
        expect(laps.isFast("birds")).toBe(true);
        expect(laps.isFast("aurora")).toBe(false);
    });

    it("keep the size they came in, if they have to", () => {
        const laps = new LapCounter();
        laps.advance(["rainbow"], 0.1, SIGHT);
        laps.advance(["rainbow"], 0.1, { ...SIGHT, resolution: 8 });
        expect(laps.of("rainbow")[4]).toBe(2);
    });

    it("have sprites that fit on their sheet", () => {
        const { width, height, pixels } = drawSheet();
        expect([width, height]).toEqual([SHEET * SPRITE, SPRITE]);
        expect(pixels.some((value) => value > 0)).toBe(true);
    });
});
