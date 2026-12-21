import { questBalanceTotal } from "@/components/features/quests/lib/reward-statistics.ts";
import type { QuestFormValues } from "@/components/features/quests/schemas/quest-form.tsx";

export interface RewardDialogContext {
    objectiveLabel: string;
    questType: string;
    otherQuestNugs: number;
    objectiveCount: number;
    canAddNugs: boolean;
    footerNote?: string;
}

/**
 * What the reward dialog shows around a reward: which objective it is on, the quest's other Nugs,
 * and whether the objective can still take a Nugs reward.
 * `rewardIndex` is the reward being edited, or undefined when adding one.
 */
export function getRewardDialogContext(
    values: QuestFormValues,
    objectiveIndex: number,
    rewardIndex?: number,
): RewardDialogContext {
    const objectives = values.objectives ?? [];
    const objective = objectives[objectiveIndex];
    const rewards = objective?.rewards ?? [];
    const others = rewards.filter((_, i) => i !== rewardIndex);
    const nugsOnObjective = others.find((reward) => reward.isBalance)?.balance;

    const description = objective?.description?.trim();
    const objectiveLabel = `Objective ${objectiveIndex + 1}${description ? ` · ${description}` : ""}`;

    const otherQuestNugs = questBalanceTotal(
        objectives,
        rewardIndex != null ? { objectiveIndex, rewardIndex } : undefined,
    );

    return {
        objectiveLabel,
        questType: values.quest_type,
        otherQuestNugs,
        objectiveCount: Math.max(1, objectives.length),
        canAddNugs: !others.some((reward) => reward.isBalance),
        footerNote: nugsOnObjective != null ? `This objective also gives ${nugsOnObjective} Nugs` : undefined,
    };
}
