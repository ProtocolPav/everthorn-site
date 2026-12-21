import { useQueryClient } from "@tanstack/react-query";
import { QuestEditForm } from "@/components/features/quests/editor/quest-edit-form.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import {
    invalidateGetQuestV1GuildsMeQuestsQuestIdGet,
    invalidateListQuestsV1GuildsMeQuestsGet,
    useCreateQuestV1GuildsMeQuestsPost,
    useGetQuestV1GuildsMeQuestsQuestIdGet,
    usePartialUpdateQuestV1GuildsMeQuestsQuestIdPut,
} from "@/api/nexuscore/quests/quests.ts";
import { invalidateListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet } from "@/api/nexuscore/daily-quests/daily-quests.ts";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { convertApiToZod, convertZodToApi } from "@/components/features/quests/editor/lib/quest-schema-conversion.ts";
import { DAILY_QUEST_TYPE } from "@/components/features/quests/config/constants.ts";
import type { QuestFormValues } from "@/components/features/quests/schemas/quest-form.tsx";
import type { QuestIn, QuestOut, QuestUpdate } from "@/api/nexuscore/model";

/** What the editor is working on. */
export type QuestEditorTarget =
    | { kind: "new" }
    | { kind: "edit"; questId: number }
    /** A new quest prefilled from an existing one. `range` replaces the source's dates (Rerun). */
    | { kind: "duplicate"; sourceId: number; range?: { start: string; end: string } };

interface QuestEditorContentProps {
    target: QuestEditorTarget;
    /** Called after a successful save. Without it, creating a quest returns to the quest list. */
    onSaved?: (quest: QuestOut) => void;
    /** Reports unsaved changes, e.g. so a dialog can warn before closing. */
    onDirtyChange?: (dirty: boolean) => void;
    /** Fill a fixed-height container, with the fields scrolling and the footer at the bottom. */
    docked?: boolean;
}

type EditorCallbacks = Pick<QuestEditorContentProps, "onSaved" | "onDirtyChange" | "docked">;

/** Loads whatever the editor needs and wires the save to the right endpoint. */
function QuestEditorContent({ target, ...callbacks }: QuestEditorContentProps) {
    if (target.kind === "edit") return <EditQuest questId={target.questId} {...callbacks} />;
    if (target.kind === "duplicate") return <DuplicateQuest sourceId={target.sourceId} range={target.range} {...callbacks} />;
    return <NewQuest {...callbacks} />;
}

function useCreateQuest() {
    const queryClient = useQueryClient();
    const createQuest = useCreateQuestV1GuildsMeQuestsPost();

    return async (value: QuestFormValues) => {
        const created = await createQuest.mutateAsync({ data: convertZodToApi(value) as QuestIn });
        await invalidateListQuestsV1GuildsMeQuestsGet(queryClient);
        return created;
    };
}

function NewQuest(callbacks: EditorCallbacks) {
    const create = useCreateQuest();
    return <QuestEditForm onSubmit={create} {...callbacks} quest={undefined} />;
}

function DuplicateQuest({
    sourceId,
    range,
    ...callbacks
}: { sourceId: number; range?: { start: string; end: string } } & EditorCallbacks) {
    const create = useCreateQuest();
    const everthornMember = useEverthornMember();
    const { data: source, isLoading, isError } = useGetQuestV1GuildsMeQuestsQuestIdGet(sourceId);

    if (isLoading) return <Spinner />;

    if (isError || !source) {
        return <p className="p-4 text-sm text-muted-foreground sm:p-6">Couldn't load the quest to copy. Close this and try again.</p>;
    }

    const base = convertApiToZod(source);
    // A copy of a daily becomes a regular quest: its type and window must be chosen again.
    const fromDaily = source.quest_type === DAILY_QUEST_TYPE;
    const defaultValues: QuestFormValues = {
        ...base,
        ...(fromDaily && {
            quest_type: undefined as unknown as QuestFormValues["quest_type"],
            range: {} as QuestFormValues["range"],
        }),
        ...(range && { range }),
        // A rerun keeps the name players know; a plain copy is marked so it isn't confused with the original.
        title: range ? base.title : `${base.title} (Copy)`,
        created_by: everthornMember.thornyUser?.thorny_id ?? base.created_by,
        objectives: base.objectives.map((objective, index) => ({
            ...objective,
            objective_id: index,
            order_index: index,
        })),
    };

    return <QuestEditForm onSubmit={create} {...callbacks} defaultValues={defaultValues} />;
}

function EditQuest({ questId, ...callbacks }: { questId: number } & EditorCallbacks) {
    const queryClient = useQueryClient();
    const { data: quest, isLoading } = useGetQuestV1GuildsMeQuestsQuestIdGet(questId);
    const updateQuest = usePartialUpdateQuestV1GuildsMeQuestsQuestIdPut();
    const isDaily = quest?.quest_type === DAILY_QUEST_TYPE;

    async function handleSubmit(value: QuestFormValues) {
        const updated = await updateQuest.mutateAsync({
            questId,
            data: convertZodToApi(value, { omitSchedule: isDaily }) as QuestUpdate,
        });
        await Promise.all([
            invalidateListQuestsV1GuildsMeQuestsGet(queryClient),
            invalidateGetQuestV1GuildsMeQuestsQuestIdGet(queryClient, questId),
            // The upcoming dailies list shows the edited flag and the new content.
            isDaily ? invalidateListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet(queryClient) : undefined,
        ]);
        return updated;
    }

    if (isLoading) return <Spinner />;

    return <QuestEditForm onSubmit={handleSubmit} {...callbacks} quest={quest} />;
}

export { QuestEditorContent };
