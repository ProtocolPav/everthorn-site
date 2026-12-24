import { describe, expect, it } from "vitest";

import { DAY } from "@/components/features/map/lib/daylight.ts";
import { effectsAt } from "@/components/features/map/lib/effects.ts";

describe("blood moon and eclipse", () => {
    it("never come by themselves, because they change the game too", () => {
        for (let hour = 0; hour < 24 * 60; hour++) {
            const now = new Date(Date.UTC(2026, 0, 1, hour * 6));
            const effects = effectsAt({ now, ticks: hour * DAY + (hour % 2) * 12000 + 6000, weather: "clear" });
            expect(effects).not.toContain("bloodMoon");
            expect(effects).not.toContain("solarEclipse");
        }
    });

    it("have the sky for themselves once the server sends one", () => {
        const now = new Date("2026-10-31T20:00:00Z");
        expect(effectsAt({ now, ticks: 18000, weather: "clear", server: "bloodMoon" })).toEqual(["bloodMoon"]);
        expect(effectsAt({ now, ticks: 6000, weather: "clear", server: "bloodMoon" })).toEqual([]);
    });
});
