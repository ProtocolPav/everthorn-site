import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";

import { useListProjectsV1GuildsMeProjectsGet } from "@/api/nexuscore/projects/projects.ts";
import {
    useListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet,
    useListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet,
} from "@/api/nexuscore/daily-quests/daily-quests.ts";
import {
    getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions,
    useListQuestsV1GuildsMeQuestsGet,
} from "@/api/nexuscore/quests/quests.ts";
import type { QuestStatisticsOut } from "@/api/nexuscore/model";
import { REGULAR_QUEST_LIST_PARAMS } from "@/components/features/quests/config/constants.ts";
import { useServerStatus } from "@/hooks/use-info.ts";
import { countNeedingAttention, getRotationQuests } from "@/components/features/quests/lib/quest-board.ts";
import { countDailyIssues } from "@/components/features/quests/daily/lib/daily-board.ts";
import { toUtcDateString } from "@/components/features/quests/daily/lib/daily-quests.ts";
import { getQuestLifecycle } from "@/components/features/quests/lib/quest-lifecycle.ts";

interface AdminNavBadges {
    /** Project applications waiting for approval. */
    pendingProjects: number;
    /** Quest board items with a problem; the same count the board shows. */
    questsNeedingAttention: number;
    /** Days in the coming week not generated yet or repeating the day before; the Daily quests count. */
    dailiesNeedingFix: number;
    /** Whether the Minecraft server is running, or null while unknown. */
    serverUp: boolean | null;
}

export type { AdminNavBadges };

/**
 * Counts for the sidebar. They use the same queries as the pages they link
 * to, so the numbers match and the requests are shared.
 */
export function useAdminNavBadges(): AdminNavBadges {
    const { data: projects } = useListProjectsV1GuildsMeProjectsGet();
    const { data: quests } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS);
    const { data: upcoming } = useListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet();
    const { data: templates } = useListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet();
    const { status } = useServerStatus();

    const rotation = useMemo(() => getRotationQuests(quests ?? []), [quests]);
    // Only live quests have problems that depend on stats.
    const live = rotation.filter((quest) => getQuestLifecycle(quest) === "active");
    const stats = useQueries({
        queries: live.map((quest) => getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions(quest.quest_id)),
    });
    const loaded = stats.map((result) => result.data).filter((data): data is QuestStatisticsOut => Boolean(data));
    const statsKey = loaded.map((stat) => `${stat.quest_id}:${stat.total_accepts}:${stat.total_completed}`).join("|");

    const questsNeedingAttention = useMemo(
        () => countNeedingAttention(rotation, new Map(loaded.map((stat) => [stat.quest_id, stat]))),
        [rotation, statsKey], // `loaded` is a new array every render; `statsKey` tracks its contents.
    );

    return {
        pendingProjects: (projects ?? []).filter((project) => project.status === "pending").length,
        questsNeedingAttention,
        dailiesNeedingFix: upcoming ? countDailyIssues(
                  toUtcDateString(new Date()),
                  upcoming,
                  // Until templates load, don't check for repeats (the same as having one template on).
                  templates ? templates.filter((template) => template.enabled ?? true).length : 1,
              ) : 0,
        serverUp: status === undefined ? null : status === "started",
    };
}
