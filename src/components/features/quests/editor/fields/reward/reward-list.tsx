import { withQuestForm } from "@/components/features/quests/editor/quest-form.ts";
import { QuestFormValues } from "@/components/features/quests/schemas/quest-form.tsx";
import { ObjectiveRewardCard } from "@/components/features/quests/editor/fields/reward/objective-reward-card.tsx";

export const RewardList = withQuestForm({
    defaultValues: {} as QuestFormValues,
    props: {
        objectiveIndex: 0,
    },

    render: function Render({ form, objectiveIndex }) {
        return (
            <form.AppField
                mode="array"
                name={`objectives[${objectiveIndex}].rewards`}
            >
                {(field) => (
                    <div className="flex flex-wrap gap-1.5 items-stretch">
                        {field.state.value?.map((reward, rewardIndex) => (
                            <ObjectiveRewardCard
                                key={`${reward.isBalance ? "balance" : "item"}-${rewardIndex}`}
                                form={form}
                                objectiveIndex={objectiveIndex}
                                rewardIndex={rewardIndex}
                                onRemove={() => field.removeValue(rewardIndex)}
                            />
                        ))}
                    </div>
                )}
            </form.AppField>
        );
    },
});
