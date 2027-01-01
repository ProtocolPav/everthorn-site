import { describe, expect, it } from "vitest";

import { formatAgo, formatChecked, formatMoment, formatMomentInline, parseGeodeTime } from "@/components/features/geode-panel/lib/geode-time.ts";

describe("parseGeodeTime", () => {
    it("reads a time without a zone as UTC", () => {
        expect(parseGeodeTime("2026-12-31 08:35:45.138003").toISOString()).toBe("2026-12-31T08:35:45.138Z");
        expect(parseGeodeTime("2026-12-31T08:35:45").toISOString()).toBe("2026-12-31T08:35:45.000Z");
    });

    it("keeps a zone that is there", () => {
        expect(parseGeodeTime("2026-12-31 08:35:45+00:00").toISOString()).toBe("2026-12-31T08:35:45.000Z");
        expect(parseGeodeTime("2026-12-31T10:35:45.5+02:00").toISOString()).toBe("2026-12-31T08:35:45.500Z");
        expect(parseGeodeTime("2026-12-31T08:35:45Z").toISOString()).toBe("2026-12-31T08:35:45.000Z");
    });

    it("says so when it isn't a time", () => {
        expect(parseGeodeTime("soon").getTime()).toBeNaN();
    });
});

// In the reader's own time zone, like the page shows them
describe("friendly times", () => {
    const now = new Date(2026, 11, 20, 15, 0);

    it("names today and yesterday", () => {
        expect(formatMoment(new Date(2026, 11, 20, 14, 10), now)).toBe("Today, 14:10");
        expect(formatMoment(new Date(2026, 11, 19, 22, 10), now)).toBe("Yesterday, 22:10");
        expect(formatMomentInline(new Date(2026, 11, 19, 10, 35), now)).toBe("yesterday at 10:35");
    });

    it("gives the date before that, and the year only when it's another one", () => {
        expect(formatMoment(new Date(2026, 11, 1, 11, 30), now)).toBe("1 Dec, 11:30");
        expect(formatMoment(new Date(2025, 11, 1, 11, 30), now)).toBe("1 Dec 2025, 11:30");
        expect(formatMomentInline(new Date(2026, 11, 1, 11, 30), now)).toBe("on 1 Dec at 11:30");
    });

    it("counts in the largest unit", () => {
        const ago = (minutes: number) => formatAgo(new Date(now.getTime() - minutes * 60_000), now);
        expect([ago(0), ago(24), ago(90), ago(3 * 1440)]).toEqual(["Just now", "24m ago", "1h ago", "3d ago"]);
    });

    it("doesn't go below zero when the clocks differ", () => {
        expect(formatAgo(new Date(now.getTime() + 30_000), now)).toBe("Just now");
    });

    it("says when updates were last checked", () => {
        const checked = (minutes: number) => formatChecked(0, minutes * 60_000);
        expect([checked(0), checked(1), checked(5), checked(125)]).toEqual([
            "Checked just now",
            "Checked 1 minute ago",
            "Checked 5 minutes ago",
            "Checked 2 hours ago",
        ]);
    });
});
