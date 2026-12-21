import type { DailyQuestOut } from "@/api/nexuscore/model";

/**
 * The daily board: which days are live, the coming week and what needs a fix.
 * Dailies are keyed by UTC date, open at 00:00 UTC and stay open 30 hours.
 */

/** How long a daily stays open. */
export const DAILY_HOURS = 30;

/** Days in "This week", starting tomorrow. */
export const WEEK_DAYS = 7;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// The same as daily-quests.ts, kept here so this file has no runtime imports and tests stay plain.
function parseQuestDate(questDate: string): Date {
    return new Date(`${questDate}T00:00:00Z`);
}

function addUtcDays(questDate: string, days: number): string {
    const date = parseQuestDate(questDate);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

/** Why a coming day needs a look: nothing generated, or the same template two days running. */
export type DailyIssue = "missing" | "repeat";

export interface WeekDay {
    /** "YYYY-MM-DD" (UTC). */
    date: string;
    daily: DailyQuestOut | null;
    issue: DailyIssue | null;
    /** The day before uses the same template; its date, for "Same template as Thursday". */
    repeatOf: string | null;
}

/**
 * The seven days after today, each with its daily (or none) and whether it
 * needs a fix. `upcoming` is the upcoming list, today included.
 * `enabledTemplates` is how many templates are on: with one or none, a repeat
 * can't be rerolled away, so it isn't flagged.
 */
export function getWeekDays(today: string, upcoming: DailyQuestOut[], enabledTemplates = Infinity): WeekDay[] {
    const repeatsMatter = enabledTemplates > 1;
    const byDate = new Map(upcoming.map((daily) => [daily.quest_date, daily]));
    return Array.from({ length: WEEK_DAYS }, (_, index) => {
        const date = addUtcDays(today, index + 1);
        const daily = byDate.get(date) ?? null;
        const before = byDate.get(addUtcDays(date, -1));
        const repeat =
            repeatsMatter &&
            daily !== null &&
            daily.template_id !== null &&
            before !== undefined &&
            before.template_id === daily.template_id;
        return {
            date,
            daily,
            issue: daily === null ? "missing" : repeat ? "repeat" : null,
            repeatOf: repeat ? addUtcDays(date, -1) : null,
        };
    });
}

/** Days generated beyond the coming week, soonest first. */
export function getFurtherAhead(today: string, upcoming: DailyQuestOut[]): DailyQuestOut[] {
    const last = addUtcDays(today, WEEK_DAYS);
    return upcoming.filter((daily) => daily.quest_date > last).sort((a, b) => a.quest_date.localeCompare(b.quest_date));
}

/** How many coming days need a fix. Also the sidebar's count for Daily quests. */
export function countDailyIssues(today: string, upcoming: DailyQuestOut[], enabledTemplates = Infinity): number {
    return getWeekDays(today, upcoming, enabledTemplates).filter((day) => day.issue !== null).length;
}

/** A daily is open from its start to its end; yesterday's overlaps today's for the first hours. */
export function isDailyOpen(daily: Pick<DailyQuestOut, "quest">, now: Date = new Date()): boolean {
    const start = new Date(daily.quest.start_time).getTime();
    const end = new Date(daily.quest.end_time).getTime();
    return start <= now.getTime() && now.getTime() < end;
}

/** How far through its open window a daily is, 0–1. */
export function dailyElapsed(daily: Pick<DailyQuestOut, "quest">, now: Date = new Date()): number {
    const start = new Date(daily.quest.start_time).getTime();
    const end = new Date(daily.quest.end_time).getTime();
    return Math.min(Math.max((now.getTime() - start) / Math.max(end - start, 1), 0), 1);
}

/** The stretch the daily timeline covers: from yesterday to the end of the coming week, plus a day for overlaps. */
export interface DailyTimelineWindow {
    start: number;
    end: number;
    /** Each day's midnight (UTC), for the column labels. */
    days: string[];
}

export function getDailyTimelineWindow(today: string): DailyTimelineWindow {
    const first = addUtcDays(today, -1);
    const days = Array.from({ length: WEEK_DAYS + 2 }, (_, index) => addUtcDays(first, index));
    const start = parseQuestDate(first).getTime();
    return { start, end: start + days.length * DAY_MS, days };
}

/** Left edge and width of a span on the timeline, as shares of its width, clipped to it. */
export function placeOnTimeline(
    window: DailyTimelineWindow,
    from: number,
    to: number,
): { left: number; width: number } | null {
    const span = window.end - window.start;
    const left = Math.max(from, window.start);
    const right = Math.min(to, window.end);
    if (right <= left) return null;
    return { left: (left - window.start) / span, width: (right - left) / span };
}
