import { describe, expect, it } from "vitest";

import {
    daysSinceLastGiven,
    findQuietItems,
    findRewardUsage,
    getRewardHeat,
    indexRewardUsage,
    questBalanceTotal,
    scalePercent,
    usageRatio,
} from "@/components/features/quests/lib/reward-statistics.ts";
import type { RewardStatisticsOut, RewardUsageOut } from "@/api/nexuscore/model";

function usage(overrides: Partial<RewardUsageOut>): RewardUsageOut {
    return {
        item: "minecraft:diamond",
        total_amount: 100,
        total_grants: 20,
        recent_amount: 10,
        recent_grants: 2,
        recent_players: 2,
        baseline_amount: 10,
        last_given_at: null,
        weekly: [],
        ...overrides,
    };
}

function stats(rewards: RewardUsageOut[]): RewardStatisticsOut {
    return {
        generated_at: "2026-12-05T00:00:00Z",
        window_start: "2026-11-05T00:00:00Z",
        rewards,
        balance_distribution: { objective_median: 3, objective_p90: 6, objective_max: 7, objectives: 10, by_quest_type: [] },
    };
}

describe("getRewardHeat", () => {
    it("is never for missing or ungiven rewards", () => {
        expect(getRewardHeat(undefined)).toBe("never");
        expect(getRewardHeat(usage({ total_grants: 0 }))).toBe("never");
    });

    it("compares recent amount against the baseline", () => {
        expect(getRewardHeat(usage({ recent_amount: 20, baseline_amount: 10 }))).toBe("hot");
        expect(getRewardHeat(usage({ recent_amount: 19, baseline_amount: 10 }))).toBe("usual");
        expect(getRewardHeat(usage({ recent_amount: 5, baseline_amount: 10 }))).toBe("usual");
        expect(getRewardHeat(usage({ recent_amount: 4, baseline_amount: 10 }))).toBe("quiet");
    });

    it("falls back when there is no baseline", () => {
        expect(getRewardHeat(usage({ recent_amount: 3, baseline_amount: 0 }))).toBe("usual");
        expect(getRewardHeat(usage({ recent_amount: 0, baseline_amount: null }))).toBe("quiet");
        expect(usageRatio(usage({ baseline_amount: 0 }))).toBeNull();
    });
});

describe("findRewardUsage", () => {
    const index = indexRewardUsage(stats([usage({}), usage({ item: null, total_amount: 50 })]));

    it("finds items and the Nugs entry", () => {
        expect(findRewardUsage(index, "minecraft:diamond")?.total_amount).toBe(100);
        expect(findRewardUsage(index, null)?.total_amount).toBe(50);
        expect(findRewardUsage(index, "minecraft:stick")).toBeUndefined();
    });

    it("ignores an unpicked item", () => {
        expect(findRewardUsage(index, "")).toBeUndefined();
    });
});

describe("findQuietItems", () => {
    it("lists quiet items, quietest first, leaving out Nugs and the excluded item", () => {
        const result = findQuietItems(stats([
            usage({ item: "minecraft:diamond", recent_amount: 30 }),
            usage({ item: "minecraft:emerald", recent_amount: 4 }),
            usage({ item: "minecraft:golden_apple", recent_amount: 0 }),
            usage({ item: "minecraft:saddle", recent_amount: 1 }),
            usage({ item: null, recent_amount: 0 }),
        ]), "minecraft:saddle");

        expect(result.map((u) => u.item)).toEqual(["minecraft:golden_apple", "minecraft:emerald"]);
    });
});

describe("daysSinceLastGiven", () => {
    it("counts whole days", () => {
        const now = new Date("2026-12-05T12:00:00Z");
        expect(daysSinceLastGiven(usage({ last_given_at: "2026-12-03T13:00:00Z" }), now)).toBe(1);
        expect(daysSinceLastGiven(usage({ last_given_at: null }), now)).toBeNull();
    });
});

describe("questBalanceTotal", () => {
    const objectives = [
        { rewards: [{ balance: 3 }, { balance: null }] },
        { rewards: [{ balance: 2 }] },
    ];

    it("adds every Nugs reward", () => {
        expect(questBalanceTotal(objectives)).toBe(5);
    });

    it("can leave one reward out", () => {
        expect(questBalanceTotal(objectives, { objectiveIndex: 0, rewardIndex: 0 })).toBe(2);
    });
});

describe("scalePercent", () => {
    it("maps 1..max to 0..100 and clamps", () => {
        expect(scalePercent(1, 10)).toBe(0);
        expect(scalePercent(10, 10)).toBe(100);
        expect(scalePercent(25, 10)).toBe(100);
        expect(scalePercent(0, 10)).toBe(0);
    });
});
