import { getQuestLifecycle } from "./quest-lifecycle.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The board timeline shows one week back and five weeks ahead of today. */
export const TIMELINE_DAYS_BEFORE = 7;
export const TIMELINE_DAYS_AFTER = 35;
const TIMELINE_SPAN = TIMELINE_DAYS_BEFORE + TIMELINE_DAYS_AFTER;

/** A live quest ending within this many days with no finishes gets flagged. */
export const ENDING_SOON_DAYS = 3;
/** Below this started rate (with enough accepts to mean something) a live quest gets flagged. */
export const LOW_START_RATE = 0.5;
const LOW_START_MIN_ACCEPTS = 10;

export type QuestFlagKind = "bad" | "warn";
export type QuestFlagFix = "extend" | "results" | "edit";

export interface QuestFlag {
    kind: QuestFlagKind;
    /** What is wrong, in a few words. */
    text: string;
    /** Label of the fix, e.g. "Extend 7 days". */
    fixLabel: string;
    fix: QuestFlagFix;
}

function startOfDay(date: Date): Date {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

/** Whole days from `now` to `date`, rounded up (a quest ending in 5 hours is "1 day" away). */
export function daysFromNow(date: Date | string, now: Date = new Date()): number {
    return Math.ceil((new Date(date).getTime() - now.getTime()) / DAY_MS);
}

/**
 * Quests that run longer than this are long-running ("forever" quests): always available
 * rather than part of the rotation. They're kept off the timeline, out of the attention count
 * and out of the schedule gap check, since they would cover every gap.
 */
export const LONG_RUNNING_DAYS = 90;

export function isLongRunning(quest: Pick<QuestOut, "start_time" | "end_time">): boolean {
    return new Date(quest.end_time).getTime() - new Date(quest.start_time).getTime() > LONG_RUNNING_DAYS * DAY_MS;
}

export function pluralDays(days: number): string {
    return days === 1 ? "1 day" : `${days} days`;
}

export function countQuestRewards(quest: Pick<QuestOut, "objectives">): number {
    return quest.objectives.reduce((total, objective) => total + (objective.rewards?.length ?? 0), 0);
}

/** Players who have started and not yet finished, failed or dropped the quest. */
export function getPlayingCount(
    stats: Pick<QuestStatisticsOut, "total_started" | "total_completed" | "total_failed" | "total_abandoned">,
): number {
    return Math.max(0, stats.total_started - stats.total_completed - stats.total_failed - stats.total_abandoned);
}

/**
 * Problems worth an admin's attention, each with the fix that solves it.
 * Stats are optional: without them only setup problems are reported.
 */
export function getQuestFlags(
    quest: QuestOut,
    stats?: QuestStatisticsOut | null,
    now: Date = new Date(),
): QuestFlag[] {
    const lifecycle = getQuestLifecycle(quest, now);
    const flags: QuestFlag[] = [];

    if (lifecycle === "active" && stats) {
        const daysLeft = daysFromNow(quest.end_time, now);
        if (daysLeft <= ENDING_SOON_DAYS && stats.total_accepts > 0 && stats.total_completed === 0) {
            flags.push({
                kind: "bad",
                text: `Ends in ${pluralDays(Math.max(daysLeft, 1))}, nobody has finished`,
                fixLabel: "Extend 7 days",
                fix: "extend",
            });
        }
        if (stats.total_accepts >= LOW_START_MIN_ACCEPTS && stats.started_rate < LOW_START_RATE) {
            flags.push({
                kind: "warn",
                text: `Only ${Math.round(stats.started_rate * 100)}% start after accepting`,
                fixLabel: "See where they stop",
                fix: "results",
            });
        }
    }

    if (lifecycle === "scheduled") {
        if (quest.objectives.length === 0) {
            flags.push({ kind: "bad", text: "No objectives yet", fixLabel: "Add objectives", fix: "edit" });
        } else if (countQuestRewards(quest) === 0) {
            flags.push({ kind: "warn", text: "No rewards set", fixLabel: "Add rewards", fix: "edit" });
        }
    }

    return flags;
}

export interface TimelineBar {
    /** Left edge as a share of the timeline width, 0–1. */
    left: number;
    /** Width as a share of the timeline width, 0–1. Never zero, so short quests stay visible. */
    width: number;
}

/** Where a quest's window sits on the board timeline, or null when it falls outside it. */
export function getTimelineBar(
    quest: Pick<QuestOut, "start_time" | "end_time">,
    now: Date = new Date(),
): TimelineBar | null {
    const origin = startOfDay(now).getTime() - TIMELINE_DAYS_BEFORE * DAY_MS;
    const toDays = (value: string) => (new Date(value).getTime() - origin) / DAY_MS;

    const start = Math.max(toDays(quest.start_time), 0);
    const end = Math.min(toDays(quest.end_time), TIMELINE_SPAN);
    if (end <= 0 || start >= TIMELINE_SPAN || end <= start) return null;

    return { left: start / TIMELINE_SPAN, width: Math.max((end - start) / TIMELINE_SPAN, 0.01) };
}

/** Position of "today" on the timeline, 0–1. */
export function getTimelineToday(): number {
    return TIMELINE_DAYS_BEFORE / TIMELINE_SPAN;
}

/** A mark on the board timeline: each week from a week ago to five weeks ahead. Today is the second. */
export interface TimelineWeek {
    date: Date;
    /** Position on the timeline, 0–1. */
    position: number;
}

/** The weekly marks on the board timeline, today included, from its start to its end. */
export function getTimelineWeeks(now: Date = new Date()): TimelineWeek[] {
    const start = startOfDay(now).getTime() - TIMELINE_DAYS_BEFORE * DAY_MS;
    const weeks: TimelineWeek[] = [];
    for (let day = 0; day <= TIMELINE_SPAN; day += 7) {
        weeks.push({ date: new Date(start + day * DAY_MS), position: day / TIMELINE_SPAN });
    }
    return weeks;
}

export interface ScheduleGap {
    /** When the last live or scheduled quest closes (or now, when nothing is planned). */
    from: Date;
    /** Where the gap starts on the timeline, 0–1. */
    left: number;
}

/** The stretch at the end of the timeline with no live or scheduled quest, if any. */
export function findScheduleGap(quests: QuestOut[], now: Date = new Date()): ScheduleGap | null {
    const upcoming = quests.filter((quest) => getQuestLifecycle(quest, now) !== "expired");
    const lastEnd = upcoming.reduce(
        (latest, quest) => Math.max(latest, new Date(quest.end_time).getTime()),
        now.getTime(),
    );

    const horizon = startOfDay(now).getTime() + TIMELINE_DAYS_AFTER * DAY_MS;
    if (lastEnd >= horizon) return null;

    const origin = startOfDay(now).getTime() - TIMELINE_DAYS_BEFORE * DAY_MS;
    return { from: new Date(lastEnd), left: Math.min(1, (lastEnd - origin) / DAY_MS / TIMELINE_SPAN) };
}

/** The quests in the rotation: live or scheduled, and not long-running. */
export function getRotationQuests(quests: QuestOut[], now: Date = new Date()): QuestOut[] {
    return quests.filter((quest) => getQuestLifecycle(quest, now) !== "expired" && !isLongRunning(quest));
}

/**
 * How many things on the quest board need an admin: each rotation quest with a
 * problem, plus a gap in the schedule. Quests without loaded stats only count
 * their setup problems.
 */
export function countNeedingAttention(
    rotation: QuestOut[],
    statsById: Map<number, QuestStatisticsOut>,
    now: Date = new Date(),
): number {
    const flagged = rotation.filter((quest) => getQuestFlags(quest, statsById.get(quest.quest_id), now).length > 0).length;
    return flagged + (findScheduleGap(rotation, now) ? 1 : 0);
}

/**
 * A past quest worth rerunning to fill a gap: the most recent one that ran in
 * the same month of an earlier year (holiday events, seasonal quests).
 */
export function findRerunSuggestion(quests: QuestOut[], gapStart: Date, now: Date = new Date()): QuestOut | null {
    const month = gapStart.getMonth();
    const candidates = quests
        .filter((quest) => getQuestLifecycle(quest, now) === "expired")
        .filter((quest) => {
            const start = new Date(quest.start_time);
            return start.getMonth() === month && start.getFullYear() < gapStart.getFullYear();
        })
        .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

    return candidates[0] ?? null;
}

/** New start and end for rerunning `quest` from `start`, keeping its original length. */
export function getRerunWindow(quest: Pick<QuestOut, "start_time" | "end_time">, start: Date): { start: Date; end: Date } {
    const length = new Date(quest.end_time).getTime() - new Date(quest.start_time).getTime();
    return { start, end: new Date(start.getTime() + length) };
}

export interface QuestHealth {
    label: string;
    tone: "good" | "warn" | "bad" | "idle";
    reason: string;
}

/** A one-line verdict on how a quest is doing, from its statistics. */
export function getQuestHealth(stats: QuestStatisticsOut): QuestHealth {
    if (stats.total_accepts === 0) {
        return { label: "No data yet", tone: "idle", reason: "Nobody has accepted this quest." };
    }
    if (stats.started_rate < 0.4) {
        return {
            label: "Players aren't starting",
            tone: "bad",
            reason: `Only ${(stats.started_rate * 100).toFixed(0)}% begin after accepting. The first objective may be unclear.`,
        };
    }
    const abandonShare = stats.total_started > 0 ? stats.total_abandoned / stats.total_started : 0;
    if (abandonShare >= 0.4) {
        return {
            label: "Players are giving up",
            tone: "warn",
            reason: `${(abandonShare * 100).toFixed(0)}% of players who start drop the quest or let it expire.`,
        };
    }
    if (stats.completion_rate < 0.3 && stats.total_started > 0) {
        return {
            label: "Players are dropping off",
            tone: "warn",
            reason: `Only ${(stats.completion_rate * 100).toFixed(0)}% finish. The objective breakdown shows where they stop.`,
        };
    }
    return {
        label: "Running well",
        tone: "good",
        reason: `${(stats.completion_rate * 100).toFixed(0)}% of accepts are completed.`,
    };
}
