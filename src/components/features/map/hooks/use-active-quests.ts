import React from "react";

import {
    useGetActiveQuestProgressV1GuildsMeQuestsProgressUserThornyIdActiveGet as useActiveProgress,
    useGetQuestV1GuildsMeQuestsQuestIdGet as useQuest,
} from "@/api/nexuscore/quests/quests.ts";
import { readQuest, type ActiveQuest } from "@/components/features/map/lib/quest-spots.ts";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";

/** Often enough to see a step finish while playing. */
const REFRESH_MS = 20_000;

/** The API answers "not found" when there's no active quest, and the last one would stay in the cache. */
function isGone(error: unknown) {
    return (error as { status?: number } | null)?.status === 404;
}

function useQuestOfType(thornyId: number | undefined, questType?: string): ActiveQuest | null {
    const { data, error } = useActiveProgress(thornyId ?? 0, questType ? { quest_type: questType } : undefined, {
        query: { enabled: !!thornyId, retry: false, staleTime: 0, refetchInterval: REFRESH_MS },
    });
    const progress = isGone(error) ? undefined : data;
    const { data: quest } = useQuest(progress?.quest_id ?? 0, { query: { enabled: !!progress } });
    return React.useMemo(
        () => (quest && progress && quest.quest_id === progress.quest_id ? readQuest(quest, progress) : null),
        [quest, progress],
    );
}

/** The signed-in player's quest and daily quest, if they send them somewhere, known or not. */
export function useActiveQuests(): ActiveQuest[] {
    const { thornyUser } = useEverthornMember();
    const quest = useQuestOfType(thornyUser?.thorny_id);
    const daily = useQuestOfType(thornyUser?.thorny_id, "daily");
    return React.useMemo(
        () =>
            [quest, daily].filter(
                (active, i): active is ActiveQuest => !!active && active.spots.length + active.clues.length > 0 && !(i === 1 && active.id === quest?.id),
            ),
        [quest, daily],
    );
}
