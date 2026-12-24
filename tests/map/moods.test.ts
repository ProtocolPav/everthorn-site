import { describe, expect, it } from "vitest";

import { DAY } from "@/components/features/map/lib/daylight.ts";
import { effectsAt, type EffectId } from "@/components/features/map/lib/effects.ts";

/** A date without any season. */
const now = new Date("2026-08-05T03:00:00Z");
const DAYS_IN_A_REAL_DAY = 72;

function timesPerRealDay(id: EffectId, time: number) {
    const days = Array.from({ length: 4000 }, (_, i) => 1_480_000 + i);
    return (days.filter((day) => effectsAt({ now, ticks: day * DAY + time, weather: "clear" }).includes(id)).length / days.length) * DAYS_IN_A_REAL_DAY;
}

describe("moods", () => {
    it("come a few times a day", () => {
        for (const [id, time] of [["aurora", 18000], ["shootingStars", 18000], ["goldenHour", 11700]] as const) {
            expect(timesPerRealDay(id, time), id).toBeGreaterThan(1);
            expect(timesPerRealDay(id, time), id).toBeLessThan(7);
        }
    });

    it("charge about one thunderstorm in five", () => {
        const days = Array.from({ length: 2000 }, (_, day) => effectsAt({ now, ticks: day * DAY, weather: "thunder" }));
        const share = days.filter((effects) => effects.includes("chargedStorm")).length / days.length;
        expect(share).toBeGreaterThan(0.15);
        expect(share).toBeLessThan(0.25);
    });

    it("need a clear sky", () => {
        for (let day = 0; day < 200; day++) expect(effectsAt({ now, ticks: day * DAY + 18000, weather: "rain" })).toEqual([]);
    });
});
