import { describe, expect, it } from "vitest";

import { effectsAt } from "@/components/features/map/lib/effects.ts";
import { easterOf, seasonOn } from "@/components/features/map/lib/seasons.ts";

const on = (day: string) => new Date(`${day}T12:00:00Z`);
const MIDNIGHT = 18000;

describe("seasons", () => {
    it("begin and end on the right days", () => {
        const days = { "2026-10-17": null, "2026-10-18": "halloween", "2026-11-01": "halloween", "2026-11-02": null, "2026-12-11": "christmas", "2027-01-01": "christmas", "2027-01-02": null, "2027-06-07": "everthorn", "2027-06-21": "everthorn", "2027-06-22": null };
        for (const [day, season] of Object.entries(days)) expect(seasonOn(on(day)), day).toBe(season);
    });

    it("finds Easter, which moves every year", () => {
        const sundays = [2024, 2025, 2026, 2027].map((year) => easterOf(year).toISOString().slice(0, 10));
        expect(sundays).toEqual(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28"]);
        expect(seasonOn(on("2026-04-01"))).toBe("easter");
        expect(seasonOn(on("2026-04-09"))).toBe(null);
    });

    it("keep the show for the day itself", () => {
        expect(effectsAt({ now: on("2026-12-24"), ticks: MIDNIGHT, weather: "clear" })).toContain("sleigh");
        expect(effectsAt({ now: on("2026-12-23"), ticks: MIDNIGHT, weather: "clear" })).not.toContain("sleigh");
    });

    it("show each effect only at its time of day", () => {
        expect(effectsAt({ now: on("2026-10-20"), ticks: MIDNIGHT + 24000 * 5, weather: "clear" })).toContain("bats");
        expect(effectsAt({ now: on("2026-10-20"), ticks: 6000, weather: "clear" })).not.toContain("bats");
    });
});
