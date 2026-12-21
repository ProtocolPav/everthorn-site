import { startOfISOWeek, subWeeks } from "date-fns";

import type { GuildWeeklyPlaytime } from "@/api/nexuscore/model";

export interface PlaytimeTrend {
    percent: number;
    diff: number;
    recentAvg: number;
    priorAvg: number;
}

/**
 * Average of the newest `size` entries against the `size` before them.
 * `newestFirst` is ordered newest first, as the API returns it. Null when
 * there isn't enough history or the earlier period had no playtime.
 */
export function comparePeriods(newestFirst: { total: number | null }[], size: number): PlaytimeTrend | null {
    if (size < 1 || newestFirst.length < size * 2) return null;
    const average = (rows: { total: number | null }[]) => rows.reduce((sum, row) => sum + (row.total ?? 0), 0) / rows.length;
    const recentAvg = average(newestFirst.slice(0, size));
    const priorAvg = average(newestFirst.slice(size, size * 2));
    if (priorAvg === 0) return null;
    return { percent: ((recentAvg - priorAvg) / priorAvg) * 100, diff: recentAvg - priorAvg, recentAvg, priorAvg };
}

export interface WeekPoint extends GuildWeeklyPlaytime {
    /** Monday of that week, as an ISO timestamp. */
    weekStart: string;
}

/**
 * The API sends a week number without a year, newest first, one entry per
 * week up to this one. Counting back from this week's Monday gives each
 * entry its real date, so the turn of the year can't mislabel them.
 */
export function withWeekStarts(newestFirst: GuildWeeklyPlaytime[], now: Date = new Date()): WeekPoint[] {
    const thisWeek = startOfISOWeek(now);
    return newestFirst.map((week, index) => ({ ...week, weekStart: subWeeks(thisWeek, index).toISOString() }));
}
