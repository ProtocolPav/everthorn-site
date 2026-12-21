import { describe, expect, it } from "vitest";

import {
    findRerunSuggestion,
    findScheduleGap,
    getPlayingCount,
    getQuestFlags,
    getRerunWindow,
    getTimelineBar,
    getTimelineToday,
    getTimelineWeeks,
    getTimelineWindow,
    getYearStripBar,
    isLongRunning,
} from "@/components/features/quests/lib/quest-board.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

const NOW = new Date(2026, 11, 1, 12, 0, 0);

function day(offset: number, hour = 12): string {
    return new Date(2026, 11, 1 + offset, hour, 0, 0).toISOString();
}

function quest(overrides: Partial<QuestOut>): QuestOut {
    return {
        quest_id: 1,
        title: "Quest",
        description: "",
        tags: [],
        quest_type: "minor",
        start_time: day(-5),
        end_time: day(5),
        created_by: { thorny_id: 1 } as QuestOut["created_by"],
        objectives: [{ objective_id: 1, rewards: [{}] } as unknown as QuestOut["objectives"][number]],
        ...overrides,
    };
}

function stats(overrides: Partial<QuestStatisticsOut>): QuestStatisticsOut {
    return {
        total_accepts: 40,
        total_completed: 10,
        started_rate: 0.8,
        ...overrides,
    } as QuestStatisticsOut;
}

describe("getQuestFlags", () => {
    it("flags a live quest ending soon that nobody has finished", () => {
        const flags = getQuestFlags(quest({ end_time: day(2) }), stats({ total_completed: 0 }), NOW);
        expect(flags).toHaveLength(1);
        expect(flags[0]).toMatchObject({ kind: "bad", fix: "extend", text: "Ends in 2 days, nobody has finished" });
    });

    it("leaves a live quest alone once someone has finished", () => {
        expect(getQuestFlags(quest({ end_time: day(2) }), stats({}), NOW)).toEqual([]);
    });

    it("flags a low start rate only with enough accepts", () => {
        expect(getQuestFlags(quest({}), stats({ started_rate: 0.3 }), NOW)[0]).toMatchObject({ fix: "results" });
        expect(getQuestFlags(quest({}), stats({ started_rate: 0.3, total_accepts: 3 }), NOW)).toEqual([]);
    });

    it("flags scheduled quests missing objectives or rewards", () => {
        const scheduled = { start_time: day(3), end_time: day(10) };
        expect(getQuestFlags(quest({ ...scheduled, objectives: [] }), null, NOW)[0].text).toBe("No objectives yet");
        const noRewards = quest({ ...scheduled, objectives: [{ objective_id: 1, rewards: [] } as never] });
        expect(getQuestFlags(noRewards, null, NOW)[0].text).toBe("No rewards set");
    });
});

describe("getTimelineBar", () => {
    it("places a quest on the 42-day window", () => {
        const bar = getTimelineBar({ start_time: day(0, 0), end_time: day(7, 0) }, getTimelineWindow([], NOW));
        expect(bar?.left).toBeCloseTo(7 / 42);
        expect(bar?.width).toBeCloseTo(7 / 42);
    });

    it("clips quests that started before the window", () => {
        expect(getTimelineBar({ start_time: day(-30), end_time: day(1, 0) }, getTimelineWindow([], NOW))?.left).toBe(0);
    });

    it("returns null outside the window", () => {
        expect(getTimelineBar({ start_time: day(-60), end_time: day(-20) }, getTimelineWindow([], NOW))).toBeNull();
        expect(getTimelineBar({ start_time: day(50), end_time: day(60) }, getTimelineWindow([], NOW))).toBeNull();
    });

    it("stretches the window in whole weeks to fit a quest further ahead", () => {
        const far = { start_time: day(50), end_time: day(60) };
        const window = getTimelineWindow([far], NOW);
        expect(window.span % 7).toBe(0);
        expect(window.span).toBeGreaterThanOrEqual(67);
        expect(getTimelineBar(far, window)).not.toBeNull();
    });
});

describe("findScheduleGap", () => {
    it("finds the gap after the last planned quest", () => {
        const gap = findScheduleGap([quest({ end_time: day(20) }), quest({ start_time: day(30), end_time: day(31) })], NOW);
        expect(gap?.from.toISOString()).toBe(day(31));
    });

    it("returns null when the horizon is covered", () => {
        expect(findScheduleGap([quest({ end_time: day(40) })], NOW)).toBeNull();
    });

    it("ignores expired quests", () => {
        expect(findScheduleGap([quest({ start_time: day(-30), end_time: day(-2) })], NOW)?.from).toEqual(NOW);
    });
});

describe("findRerunSuggestion", () => {
    it("suggests the latest quest from the same month of an earlier year", () => {
        const older = quest({ quest_id: 2, start_time: new Date(2024, 11, 10).toISOString(), end_time: new Date(2025, 0, 2).toISOString() });
        const newer = quest({ quest_id: 3, start_time: new Date(2025, 11, 10).toISOString(), end_time: new Date(2026, 0, 4).toISOString() });
        const other = quest({ quest_id: 4, start_time: new Date(2025, 9, 1).toISOString(), end_time: new Date(2025, 9, 20).toISOString() });
        expect(findRerunSuggestion([older, other, newer], new Date(2026, 11, 26), NOW)?.quest_id).toBe(3);
    });
});

describe("getRerunWindow", () => {
    it("keeps the original length", () => {
        const start = new Date(2026, 11, 26);
        const { end } = getRerunWindow({ start_time: day(0), end_time: day(10) }, start);
        expect(end.getTime() - start.getTime()).toBe(10 * 24 * 60 * 60 * 1000);
    });
});

describe("getPlayingCount", () => {
    it("counts players still working on the quest", () => {
        expect(getPlayingCount({ total_started: 50, total_completed: 20, total_failed: 5, total_abandoned: 10 })).toBe(15);
    });

    it("never goes below zero", () => {
        expect(getPlayingCount({ total_started: 1, total_completed: 2, total_failed: 0, total_abandoned: 0 })).toBe(0);
    });
});

describe("isLongRunning", () => {
    it("treats weekly and seasonal quests as part of the rotation", () => {
        expect(isLongRunning(quest({ start_time: day(-20), end_time: day(22) }))).toBe(false);
        expect(isLongRunning(quest({ start_time: day(0), end_time: day(90) }))).toBe(false);
    });

    it("flags quests that run for months or years", () => {
        expect(isLongRunning(quest({ start_time: day(0), end_time: day(91) }))).toBe(true);
        expect(isLongRunning(quest({ start_time: day(-170), end_time: day(1126) }))).toBe(true);
    });
});

describe("getTimelineWeeks", () => {
    it("marks each week from a week ago to five weeks ahead, with today second", () => {
        const now = new Date(2026, 11, 21, 15, 30);
        const weeks = getTimelineWeeks(getTimelineWindow([], now));
        expect(weeks).toHaveLength(7);
        expect(weeks[0].position).toBe(0);
        expect(weeks[6].position).toBe(1);
        expect(weeks[1].date).toEqual(new Date(2026, 11, 21));
        expect(weeks[2].date).toEqual(new Date(2026, 11, 28));
        expect(weeks[1].position).toBeCloseTo(getTimelineToday(getTimelineWindow([], now)));
    });
});

describe("getYearStripBar", () => {
    it("places a run within the year it started in", () => {
        const bar = getYearStripBar({ start_time: "2026-07-01T00:00:00", end_time: "2026-07-15T00:00:00" });
        expect(bar.year).toBe(2026);
        expect(bar.left).toBeCloseTo(181 / 365, 3);
        expect(bar.width).toBeCloseTo(14 / 365, 3);
        expect(bar.continues).toBe(false);
    });

    it("runs to the edge when a quest crosses New Year", () => {
        const bar = getYearStripBar({ start_time: "2025-12-20T00:00:00", end_time: "2026-01-05T00:00:00" });
        expect(bar.year).toBe(2025);
        expect(bar.left + bar.width).toBeCloseTo(1, 5);
        expect(bar.continues).toBe(true);
    });
});
