import { describe, expect, it } from "vitest";

import { daysAway, formatMemberFor, nextBirthday } from "@/components/features/players/lib/players.ts";

const now = new Date(2026, 11, 20, 15);

describe("nextBirthday", () => {
    it("uses this year while the day is still ahead, today included", () => {
        expect(nextBirthday("2001-12-22", now)).toEqual(new Date(2026, 11, 22));
        expect(nextBirthday("1999-12-20", now)).toEqual(new Date(2026, 11, 20));
    });

    it("moves to next year once the day has passed", () => {
        expect(nextBirthday("2003-01-01", now)).toEqual(new Date(2027, 0, 1));
    });
});

describe("daysAway", () => {
    it("words short distances", () => {
        expect(daysAway(new Date(2026, 11, 20), now)).toBe("today");
        expect(daysAway(new Date(2026, 11, 21), now)).toBe("tomorrow");
        expect(daysAway(new Date(2027, 0, 1), now)).toBe("in 12 days");
    });
});

describe("formatMemberFor", () => {
    it("gives years and months", () => {
        expect(formatMemberFor("2024-03-14", now)).toBe("2y 9m");
        expect(formatMemberFor("2026-07-01", now)).toBe("5m");
        expect(formatMemberFor("2025-12-01", now)).toBe("1y");
        expect(formatMemberFor("2026-12-10", now)).toBe("New");
    });
});
