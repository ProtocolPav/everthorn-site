import type { RewardStatisticsOut, RewardUsageOut } from "@/api/nexuscore/model";

/**
 * How busy a reward has been lately, compared with its usual pace.
 * - `never`: no quest has given it yet
 * - `quiet`: given out at less than half its usual pace
 * - `usual`: in line with its usual pace (or there is no earlier history to compare with)
 * - `hot`: given out at twice its usual pace or more
 */
export type RewardHeat = "never" | "quiet" | "usual" | "hot";

export const HOT_RATIO = 2;
export const QUIET_RATIO = 0.5;

/** Nugs are scarce: objectives usually give between these amounts. */
export const NUGS_USUAL_MIN = 1;
export const NUGS_USUAL_MAX = 7;

/** Parameters the quest editor asks nexuscore for. Keep them stable so the query is shared and cached. */
export const REWARD_STATISTICS_PARAMS = {
    window_days: 30,
    baseline_windows: 3,
    weeks: 12,
    distribution_days: 90,
} as const;

/** The last `RECENT_WEEKS` weekly buckets roughly cover the recent window. */
export const RECENT_WEEKS = 4;

const BALANCE_KEY = "balance";

function usageKey(item: string | null | undefined): string {
    return item ?? BALANCE_KEY;
}

export function indexRewardUsage(stats: RewardStatisticsOut | undefined): Map<string, RewardUsageOut> {
    const map = new Map<string, RewardUsageOut>();
    for (const usage of stats?.rewards ?? []) {
        map.set(usageKey(usage.item), usage);
    }
    return map;
}

/** Looks up usage for an item ID, or for Nugs when `item` is null. */
export function findRewardUsage(
    index: Map<string, RewardUsageOut>,
    item: string | null | undefined,
): RewardUsageOut | undefined {
    if (item === "") return undefined;
    return index.get(usageKey(item));
}

/** recent / baseline, or null when there is no baseline to compare with. */
export function usageRatio(usage: RewardUsageOut | undefined): number | null {
    if (!usage || usage.baseline_amount == null || usage.baseline_amount <= 0) return null;
    return usage.recent_amount / usage.baseline_amount;
}

export function getRewardHeat(usage: RewardUsageOut | undefined): RewardHeat {
    if (!usage || usage.total_grants === 0) return "never";

    const ratio = usageRatio(usage);
    if (ratio == null) {
        // No earlier history: anything given recently is all we know about, so call it usual
        return usage.recent_amount > 0 ? "usual" : "quiet";
    }
    if (ratio >= HOT_RATIO) return "hot";
    if (ratio < QUIET_RATIO) return "quiet";
    return "usual";
}

/**
 * Items that have been rewarded before but are quiet lately, quietest first.
 * Good alternatives to suggest when the chosen item is hot.
 */
export function findQuietItems(
    stats: RewardStatisticsOut | undefined,
    exclude: string | null | undefined,
    limit = 4,
): RewardUsageOut[] {
    return (stats?.rewards ?? [])
        .filter((usage) => usage.item != null && usage.item !== exclude && getRewardHeat(usage) === "quiet")
        .sort((a, b) => (usageRatio(a) ?? 0) - (usageRatio(b) ?? 0) || b.total_grants - a.total_grants)
        .slice(0, limit);
}

/** Days since the reward was last given, or null if never. */
export function daysSinceLastGiven(usage: RewardUsageOut | undefined, now: Date = new Date()): number | null {
    if (!usage?.last_given_at) return null;
    const diff = now.getTime() - new Date(usage.last_given_at).getTime();
    return Math.max(0, Math.floor(diff / 86_400_000));
}

interface RewardLike {
    balance?: number | null;
}

interface ObjectiveLike {
    rewards?: RewardLike[];
}

/**
 * Total Nugs a quest pays across all its objectives.
 * `skip` leaves out one reward, so a reward being edited can be swapped for its draft amount.
 */
export function questBalanceTotal(
    objectives: ObjectiveLike[],
    skip?: { objectiveIndex: number; rewardIndex: number },
): number {
    let total = 0;
    objectives.forEach((objective, objectiveIndex) => {
        (objective.rewards ?? []).forEach((reward, rewardIndex) => {
            if (skip && skip.objectiveIndex === objectiveIndex && skip.rewardIndex === rewardIndex) return;
            total += reward.balance ?? 0;
        });
    });
    return total;
}

/** Where an amount sits on a 1..scaleMax scale, as a percentage clamped to 0-100. */
export function scalePercent(amount: number, scaleMax: number): number {
    if (scaleMax <= 1) return 0;
    const clamped = Math.min(Math.max(amount, 1), scaleMax);
    return ((clamped - 1) / (scaleMax - 1)) * 100;
}
