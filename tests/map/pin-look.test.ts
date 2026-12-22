import { describe, expect, it } from "vitest";

import { pinLook } from "@/components/features/map/lib/pin-look";

const still = { shown: 1, pointedOut: 0, anyPointedOut: 0, reducedMotion: false };

describe("pinLook", () => {
    it("leaves a shown pin as it is", () => {
        expect(pinLook(still)).toEqual({ scale: 1, lift: 0, opacity: 1, onTop: false });
    });

    it("starts small, see-through and off the ground", () => {
        const look = pinLook({ ...still, shown: 0 });
        expect(look.scale).toBeCloseTo(0.5);
        expect(look.opacity).toBe(0);
        expect(look.lift).toBeGreaterThan(0);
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
        expect(pinLook({ shown: 0.2, pointedOut: 1, anyPointedOut: 1, reducedMotion: true })).toMatchObject({ scale: 1, lift: 0 });
    });
});
