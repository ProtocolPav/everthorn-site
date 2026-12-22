import { describe, expect, it } from "vitest";

import { patterOf, pinLook, rippled } from "@/components/features/map/lib/pin-look";

const still = { shown: 1, pointedOut: 0, anyPointedOut: 0, reducedMotion: false };

describe("pinLook", () => {
    it("leaves a shown pin as it is", () => {
        expect(pinLook(still)).toEqual({ scale: 1, stretch: 1, lift: 0, opacity: 1, onTop: false });
    });

    it("falls at its full size and lands with a squash", () => {
        const start = pinLook({ ...still, shown: 0 });
        expect(start).toMatchObject({ scale: 1, stretch: 1, opacity: 0 });
        expect(start.lift).toBeGreaterThan(pinLook({ ...still, shown: 0.3 }).lift);
        expect(pinLook({ ...still, shown: 0.65 })).toMatchObject({ lift: 0, opacity: 1 });
        expect(pinLook({ ...still, shown: 0.65 }).stretch).toBeLessThan(0.9);
    });

    it("grows the kind being pointed out and dims the others", () => {
        const chosen = pinLook({ ...still, pointedOut: 1, anyPointedOut: 1 });
        expect(chosen).toMatchObject({ opacity: 1, onTop: true });
        expect(chosen.scale).toBeGreaterThan(1);
        const other = pinLook({ ...still, anyPointedOut: 1 });
        expect(other.scale).toBe(1);
        expect(other.opacity).toBeLessThan(0.5);
    });

    it("only fades with reduced motion", () => {
        expect(pinLook({ shown: 0.2, pointedOut: 1, anyPointedOut: 1, reducedMotion: true })).toMatchObject({
            scale: 1,
            stretch: 1,
            lift: 0,
        });
    });
});

describe("rippled", () => {
    it("starts in the middle of the screen and ends at the corners", () => {
        expect(rippled(0.3, 0, 0)).toBeGreaterThan(rippled(0.3, 0.5, 0));
        for (const distance of [0, 0.5, 1, 4]) {
            for (const patter of [0, 1]) {
                expect(rippled(0, distance, patter)).toBe(0);
                expect(rippled(1, distance, patter)).toBeCloseTo(1);
            }
        }
    });

    it("spreads out pins that are next to each other", () => {
        const patters = Array.from({ length: 40 }, (_, index) => patterOf(`project-${index}`));
        expect(patterOf("project-3")).toBe(patters[3]);
        expect(Math.min(...patters)).toBeLessThan(0.2);
        expect(Math.max(...patters)).toBeGreaterThan(0.8);
        expect(Math.max(...patters)).toBeLessThanOrEqual(1);
    });
});
