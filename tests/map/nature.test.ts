import { describe, expect, it } from "vitest";

import { DAY } from "@/components/features/map/lib/daylight.ts";
import { effectsAt, strengthAt } from "@/components/features/map/lib/effects.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

const NOON = 100 * DAY + 6000;
/** A date without any season or special evening. */
const now = new Date("2026-08-05T03:00:00Z");
const after = (minutes: number, ticks = NOON, weather: Weather = "clear") =>
    effectsAt({ now, ticks, weather, dryAt: new Date(now.getTime() - minutes * 60_000) });

describe("nature", () => {
    it("shows a rainbow for five minutes after the rain, by day", () => {
        expect(after(4)).toContain("rainbow");
        expect(after(6)).not.toContain("rainbow");
        expect(after(4, NOON + 12000)).not.toContain("rainbow");
        expect(after(4, NOON, "rain")).not.toContain("rainbow");
        expect(effectsAt({ now, ticks: NOON, weather: "clear" })).not.toContain("rainbow");
    });

    it("lifts the fog slowly until noon", () => {
        const fog = [22600, 2000, 4000, 5600].map((time) => strengthAt("morningFog", time));
        expect(fog[0]).toBe(0);
        expect(fog[1]).toBe(1);
        expect(fog[2]).toBeGreaterThan(0.2);
        expect(fog[2]).toBeLessThan(0.8);
        expect(fog[3]).toBe(0);
    });

    it("keeps one morning's fog when the next day begins", () => {
        const hasFog = (ticks: number) => effectsAt({ now, ticks, weather: "clear" }).includes("morningFog");
        for (let day = 1; day < 60; day++) expect(hasFog(day * DAY - 500), String(day)).toBe(hasFog(day * DAY + 500));
    });
});
