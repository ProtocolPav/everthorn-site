import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions } from "@/api/nexuscore/quests/quests.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Stats are loaded for quests still live or that ended within this window (two 30-day periods). */
const LOOKBACK_DAYS = 60;
const PERIOD_DAYS = 30;
/** The trend lines group days in pairs: 15 points across 30 days. */
const TREND_BUCKET_DAYS = 2;

export interface BoardPeriodTotals {
    accepts: number;
    completions: number;
    /** completions / accepts, 0 when nothing was accepted. */
    finishRate: number;
}

export interface BoardSummary {
    current: BoardPeriodTotals;
    previous: BoardPeriodTotals;
    /** Per-bucket values over the last 30 days, oldest first. */
    trend: { accepts: number[]; completions: number[]; finishRate: number[] };
}

interface QuestBoardStats {
    statsById: Map<number, QuestStatisticsOut>;
    summary: BoardSummary | null;
    isLoading: boolean;
}

function emptyTotals(): BoardPeriodTotals {
    return { accepts: 0, completions: 0, finishRate: 0 };
}

function summarize(stats: QuestStatisticsOut[], now: Date): BoardSummary {
    const current = emptyTotals();
    const previous = emptyTotals();
    const buckets = PERIOD_DAYS / TREND_BUCKET_DAYS;
    const trendAccepts = new Array<number>(buckets).fill(0);
    const trendCompletions = new Array<number>(buckets).fill(0);

    for (const entry of stats.flatMap((stat) => stat.daily_activity)) {
        const daysAgo = Math.floor((now.getTime() - new Date(entry.date).getTime()) / DAY_MS);
        if (daysAgo < 0 || daysAgo >= PERIOD_DAYS * 2) continue;

        const period = daysAgo < PERIOD_DAYS ? current : previous;
        period.accepts += entry.accepts;
        period.completions += entry.completions;

        if (daysAgo < PERIOD_DAYS) {
            const bucket = buckets - 1 - Math.floor(daysAgo / TREND_BUCKET_DAYS);
            trendAccepts[bucket] += entry.accepts;
            trendCompletions[bucket] += entry.completions;
        }
    }

    for (const period of [current, previous]) {
        period.finishRate = period.accepts > 0 ? period.completions / period.accepts : 0;
    }

    return {
        current,
        previous,
        trend: {
            accepts: trendAccepts,
            completions: trendCompletions,
            finishRate: trendAccepts.map((accepts, index) => (accepts > 0 ? trendCompletions[index] / accepts : 0)),
        },
    };
}

/**
 * Statistics for the quests the board cares about: everything live, plus
 * quests that ended recently enough to count toward the 30-day totals.
 *
 * TODO(backend): replace the per-quest requests with one overview endpoint
 * once nexuscore has it (request 14 in docs/api/nexuscore-requests.md).
 */
export function useQuestBoardStats(quests: QuestOut[] | undefined): QuestBoardStats {
    const relevant = useMemo(() => {
        const cutoff = Date.now() - LOOKBACK_DAYS * DAY_MS;
        const now = Date.now();
        return (quests ?? []).filter(
            (quest) => new Date(quest.start_time).getTime() <= now && new Date(quest.end_time).getTime() >= cutoff,
        );
    }, [quests]);

    const results = useQueries({
        queries: relevant.map((quest) => getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions(quest.quest_id)),
    });

    const loaded = results.map((result) => result.data).filter((data): data is QuestStatisticsOut => Boolean(data));
    const isLoading = results.some((result) => result.isLoading);
    // Re-derive only when the set of loaded stats changes.
    const signature = loaded.map((stat) => `${stat.quest_id}:${stat.total_accepts}:${stat.total_completed}`).join("|");

    return useMemo(() => {
        const statsById = new Map(loaded.map((stat) => [stat.quest_id, stat]));
        return { statsById, summary: loaded.length > 0 ? summarize(loaded, new Date()) : null, isLoading };
    }, [signature, isLoading]); // `loaded` is a new array every render; `signature` tracks its contents.
}
