import { describe, expect, it } from "vitest";

import { DAY, NOON, skyAt } from "@/components/features/map/lib/daylight.ts";
import { cloudsOf, coverAt, dayOf, moonLight, moonPhase, nextDay } from "@/components/features/map/lib/days.ts";

describe("days", () => {
    it("reads the day from the game's own time", () => {
        expect(dayOf(0)).toBe(0);
        expect(dayOf(DAY - 1)).toBe(0);
        expect(dayOf(4599944333)).toBe(191664);
    });

    it("has every kind of day about as often as it should", () => {
        const days = Array.from({ length: 2000 }, (_, i) => cloudsOf(1_480_000 + i));
        const share = (kind: string) => days.filter((day) => day === kind).length / days.length;
        for (const kind of ["clear", "few", "cloudy"]) expect(share(kind)).toBeGreaterThan(0.2);
    });

    it("keeps a day's clouds until sunset, and turns them into the next ones without a jump", () => {
        const day = nextDay(100, (at) => cloudsOf(at) !== cloudsOf(at + 1));
        expect(coverAt(day * DAY)).toBe(coverAt(day * DAY + DAY / 2));
        for (let time = day * DAY; time < (day + 2) * DAY; time += 100) expect(Math.abs(coverAt(time + 100) - coverAt(time))).toBeLessThan(0.02);
    });

    it("follows the game's moon: full every eighth night", () => {
        expect([0, 4, 8].map(moonPhase)).toEqual([0, 4, 0]);
        expect([0, 2, 4].map(moonLight)).toEqual([1, 0.5, 0]);
        const [full, none] = [1, 0].map((moon) => skyAt(18000, moon).tint[0]);
        expect(full).toBeGreaterThan(none);
        expect(skyAt(NOON, 1)).toEqual(skyAt(NOON, 0));
    });
});
