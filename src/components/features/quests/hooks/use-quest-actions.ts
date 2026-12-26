import { toast } from "sonner";
import { QUEST_EXTENSION_DAYS } from "@/components/features/quests/config/constants.ts";
import {
    invalidateGetQuestV1GuildsMeQuestsQuestIdGet,
    invalidateListQuestsV1GuildsMeQuestsGet,
    usePartialUpdateQuestV1GuildsMeQuestsQuestIdPatch
} from "@/api/nexuscore/quests/quests.ts";
import {QuestOut, QuestUpdate} from "@/api/nexuscore/model";
import {useQueryClient} from "@tanstack/react-query";
import { copyText } from "@/lib/clipboard.ts";

export function useQuestActions(quest: QuestOut) {
    const queryClient = useQueryClient();
    const updateQuest = usePartialUpdateQuestV1GuildsMeQuestsQuestIdPatch()

    async function refresh() {
        await Promise.all([
            invalidateListQuestsV1GuildsMeQuestsGet(queryClient),
            invalidateGetQuestV1GuildsMeQuestsQuestIdGet(queryClient, quest.quest_id),
        ])
    }

    /**
     * Applies a schedule change and offers an Undo that restores the previous
     * value, so one-click actions on the board are safe to use.
     */
    function update(data: QuestUpdate, previous: QuestUpdate, success: string, failure: string) {
        updateQuest.mutate(
            { questId: quest.quest_id, data },
            {
                onSuccess: async () => {
                    await refresh()
                    toast.success(success, {
                        action: {
                            label: 'Undo',
                            onClick: () => updateQuest.mutate(
                                { questId: quest.quest_id, data: previous },
                                {
                                    onSuccess: async () => {
                                        await refresh()
                                        toast.info(`Undid the change to "${quest.title}"`)
                                    },
                                    onError: () => toast.error("Couldn't undo the change. Edit the quest's dates instead."),
                                },
                            ),
                        },
                    })
                },
                onError: () => toast.error(failure),
            }
        );
    }

    function expireNow() {
        update(
            { end_time: new Date().toISOString() },
            { end_time: quest.end_time },
            `"${quest.title}" has ended`,
            'Failed to expire quest',
        )
    }

    function extend() {
        const dateEnd = new Date(quest.end_time);
        dateEnd.setDate(dateEnd.getDate() + QUEST_EXTENSION_DAYS);
        update(
            { end_time: dateEnd.toISOString() },
            { end_time: quest.end_time },
            `"${quest.title}" extended by ${QUEST_EXTENSION_DAYS} days`,
            'Failed to extend quest',
        )
    }

    function resume() {
        const dateNow = new Date();
        dateNow.setDate(dateNow.getDate() + QUEST_EXTENSION_DAYS);
        update(
            { end_time: dateNow.toISOString() },
            { end_time: quest.end_time },
            `"${quest.title}" is running for ${QUEST_EXTENSION_DAYS} more days`,
            'Failed to reopen quest',
        )
    }

    function startNow() {
        update(
            { start_time: new Date().toISOString() },
            { start_time: quest.start_time },
            `"${quest.title}" is live`,
            'Failed to start quest',
        )
    }

    async function exportJson() {
        if (!(await copyText(JSON.stringify(quest, null, 2), 'the JSON'))) return;
        toast.info('Copied to clipboard!');
    }

    return { expireNow, extend, resume, startNow, exportJson };
}
