import { describe, expect, it } from "vitest";

import { SKIES, isPlainDay, isTimeOfDay, lampShine, mixSkies } from "@/components/features/map/lib/daylight";

describe("daylight", () => {
    it("leaves the map alone by day, and only then", () => {
        expect(isPlainDay(SKIES.day)).toBe(true);
        expect(isPlainDay(SKIES.dusk)).toBe(false);
        expect(isPlainDay(mixSkies(SKIES.night, SKIES.day, 0.99))).toBe(false);
    });

    it("moves evenly from one time to the next", () => {
        expect(mixSkies(SKIES.day, SKIES.night, 0)).toEqual(SKIES.day);
        expect(mixSkies(SKIES.day, SKIES.night, 1)).toEqual(SKIES.night);
        expect(mixSkies(SKIES.day, SKIES.night, 0.5).lights).toBe(0.5);
    });

    it("only accepts times it knows", () => {
        expect(isTimeOfDay("night")).toBe(true);
        for (const value of [null, "noon", "toString", 3]) expect(isTimeOfDay(value)).toBe(false);
    });

    it("lets lights shine more from afar", () => {
        expect(lampShine(16)).toBeGreaterThan(lampShine(1));
    });
});
