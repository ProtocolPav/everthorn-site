import { useMemo } from "react";
import { useGetRewardStatisticsV1GuildsMeQuestsRewardsStatisticsGet } from "@/api/nexuscore/quests/quests.ts";
import type { RewardUsageOut } from "@/api/nexuscore/model";
import { REWARD_STATISTICS_PARAMS, findRewardUsage, indexRewardUsage } from "@/components/features/quests/lib/reward-statistics.ts";

/**
 * How much of each reward players have received from quests, for the quest editor.
 * One cached request serves every reward card and dialog on the page.
 */
export function useRewardStatistics() {
    const query = useGetRewardStatisticsV1GuildsMeQuestsRewardsStatisticsGet(REWARD_STATISTICS_PARAMS);
    const index = useMemo(() => indexRewardUsage(query.data), [query.data]);

    function usageFor(item: string | null | undefined): RewardUsageOut | undefined {
        return findRewardUsage(index, item);
    }

    return {
        stats: query.data,
        isLoading: query.isLoading,
        isError: query.isError,
        usageFor,
    };
}
