import { describe, expect, it } from "vitest";

import { comparePeriods, withWeekStarts } from "@/components/features/playtime/lib/playtime.ts";

const week = (n: number, total: number) => ({ week: n, total, unique_players: 1, total_sessions: 1, average_playtime_per_session: null });

describe("comparePeriods", () => {
    it("compares the newest period with the one before", () => {
        const trend = comparePeriods([{ total: 30 }, { total: 30 }, { total: 20 }, { total: 20 }], 2);
        expect(trend?.percent).toBeCloseTo(50);
        expect(trend?.diff).toBe(10);
    });

    it("needs two full periods and some earlier playtime", () => {
        expect(comparePeriods([{ total: 1 }, { total: 1 }, { total: 1 }], 2)).toBeNull();
        expect(comparePeriods([{ total: 5 }, { total: 0 }], 1)).toBeNull();
    });
});

describe("withWeekStarts", () => {
    it("dates weeks across the new year from this week back", () => {
        // Wednesday, 6 January 2027: ISO week 1 starts Monday 4 January.
        const now = new Date(2027, 0, 6, 12);
        const [thisWeek, lastWeek, twoBack] = withWeekStarts([week(1, 0), week(53, 0), week(52, 0)], now);
        expect(new Date(thisWeek.weekStart)).toEqual(new Date(2027, 0, 4));
        expect(new Date(lastWeek.weekStart)).toEqual(new Date(2026, 11, 28));
        expect(new Date(twoBack.weekStart)).toEqual(new Date(2026, 11, 21));
    });
});
