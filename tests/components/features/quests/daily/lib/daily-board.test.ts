import { describe, expect, it } from "vitest";
import {
    countDailyIssues,
    dailyElapsed,
    getDailyTimelineWindow,
    getFurtherAhead,
    getWeekDays,
    isDailyOpen,
    placeOnTimeline,
} from "@/components/features/quests/daily/lib/daily-board.ts";
import type { DailyQuestOut } from "@/api/nexuscore/model";

const TODAY = "2026-12-20";

function daily(date: string, templateId: number | null): DailyQuestOut {
    const start = new Date(`${date}T00:00:00Z`);
    return {
        quest_date: date,
        template_id: templateId,
        quest: {
            start_time: start.toISOString(),
            end_time: new Date(start.getTime() + 30 * 3600 * 1000).toISOString(),
        } as DailyQuestOut["quest"],
    };
}

describe("getWeekDays", () => {
    it("lists the seven days after today and flags gaps and repeats", () => {
        const upcoming = [
            daily("2026-12-20", 1),
            daily("2026-12-21", 1),
            daily("2026-12-22", 2),
            daily("2026-12-23", 3),
            daily("2026-12-24", 4),
            daily("2026-12-25", 4),
            daily("2026-12-26", null),
        ];
        const week = getWeekDays(TODAY, upcoming);
        expect(week.map((day) => day.date)).toEqual([
            "2026-12-21",
            "2026-12-22",
            "2026-12-23",
            "2026-12-24",
            "2026-12-25",
            "2026-12-26",
            "2026-12-27",
        ]);
        expect(week.map((day) => day.issue)).toEqual(["repeat", null, null, null, "repeat", null, "missing"]);
        expect(week[4].repeatOf).toBe("2026-12-24");
        expect(countDailyIssues(TODAY, upcoming)).toBe(3);
        // With one template on, repeats can't be avoided, so only the missing days count.
        expect(getWeekDays(TODAY, upcoming, 1).filter((day) => day.issue === "repeat")).toHaveLength(0);
    });
});

describe("getFurtherAhead", () => {
    it("keeps only days past the coming week, soonest first", () => {
        const upcoming = [daily("2027-01-01", null), daily("2026-12-22", 1), daily("2026-12-31", 2)];
        expect(getFurtherAhead(TODAY, upcoming).map((day) => day.quest_date)).toEqual(["2026-12-31", "2027-01-01"]);
    });
});

describe("open window", () => {
    it("knows yesterday's daily is still open in the first hours of today", () => {
        const yesterday = daily("2026-12-19", 1);
        expect(isDailyOpen(yesterday, new Date("2026-12-20T04:00:00Z"))).toBe(true);
        expect(isDailyOpen(yesterday, new Date("2026-12-20T07:00:00Z"))).toBe(false);
        expect(dailyElapsed(yesterday, new Date("2026-12-19T15:00:00Z"))).toBeCloseTo(0.5);
    });
});

describe("getDailyTimelineWindow", () => {
    it("runs from yesterday for nine days and clips spans to it", () => {
        const window = getDailyTimelineWindow(TODAY);
        expect(window.days[0]).toBe("2026-12-19");
        expect(window.days).toHaveLength(9);
        const bar = placeOnTimeline(window, Date.parse("2026-12-19T00:00:00Z"), Date.parse("2026-12-20T06:00:00Z"));
        expect(bar?.left).toBe(0);
        expect(bar?.width).toBeCloseTo(30 / (9 * 24));
        expect(placeOnTimeline(window, Date.parse("2027-02-01T00:00:00Z"), Date.parse("2027-02-02T00:00:00Z"))).toBeNull();
    });
});
