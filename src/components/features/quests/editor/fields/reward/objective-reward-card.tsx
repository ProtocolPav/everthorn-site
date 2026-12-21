import { useState } from "react";
import { CoinsIcon, GiftIcon } from "@phosphor-icons/react";
import { useStore } from "@tanstack/react-form";
import { RewardDialog } from "@/components/features/quests/editor/fields/reward/reward-dialog.tsx";
import { getRewardDialogContext } from "@/components/features/quests/editor/fields/reward/reward-dialog-context.ts";
import { RewardSummaryCard } from "@/components/features/quests/editor/fields/reward/reward-summary-card.tsx";
import { withQuestForm } from "@/components/features/quests/editor/quest-form.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { useRewardStatistics } from "@/components/features/quests/hooks/use-reward-statistics.ts";
import { fieldMetaHasErrorsTouched } from "@/components/features/quests/lib/form-utils.ts";
import { getItemTexture } from "@/lib/item-textures.ts";
import type { QuestFormValues, RewardFormValues } from "@/components/features/quests/schemas/quest-form.tsx";

/** One reward on an objective: a summary card that opens the reward dialog for editing. */
export const ObjectiveRewardCard = withQuestForm({
    defaultValues: {} as QuestFormValues,
    props: {
        objectiveIndex: 0,
        rewardIndex: 0,
        onRemove: () => {},
    },

    render: function Render({ form, objectiveIndex, rewardIndex, onRemove }) {
        const [open, setOpen] = useState(false);
        const statistics = useRewardStatistics();

        const reward = useStore(form.store, (state) =>
            state.values.objectives[objectiveIndex]?.rewards[rewardIndex] as RewardFormValues | undefined,
        );

        // Border goes red when any field in this reward has errors (after touch or submit)
        const hasErrors = useStore(form.store, (state) => {
            const prefix = `objectives[${objectiveIndex}].rewards[${rewardIndex}]`;
            return fieldMetaHasErrorsTouched(state.fieldMeta as Parameters<typeof fieldMetaHasErrorsTouched>[0], prefix, state.submissionAttempts > 0);
        });

        if (!reward) return null;

        const isBalance = reward.isBalance;
        const usage = statistics.usageFor(isBalance ? null : reward.item);
        const showUsage = !statistics.isLoading && !statistics.isError && (isBalance || Boolean(reward.item));

        let title;
        let label;
        let hint;
        if (isBalance) {
            const amount = reward.balance;
            title = (
                <>
                    <CoinsIcon size={16} weight="fill" className="text-gold" />
                    <span>Nugs</span>
                    <span className="text-muted-foreground">{amount ?? "Set amount"}</span>
                </>
            );
            label = "Edit Nugs reward";
            hint = amount != null ? `Amount: ${amount}` : "Click to set the amount";
        } else {
            const texture = getItemTexture(reward.item);
            const name = reward.display_name || (reward.item ? formatNamespacedId(reward.item) : null);
            const count = reward.count ?? 1;
            title = (
                <>
                    {texture ? <img src={texture} alt="" className="size-4 pixelated" /> : <GiftIcon size={14} weight="fill" />}
                    {count > 1 && (
                        <Badge variant="secondary" className="h-4 px-1 py-0 font-mono text-[10px]">x{count}</Badge>
                    )}
                    <span className="max-w-40 truncate">{name ?? "Select item"}</span>
                </>
            );
            label = `Edit ${name ?? "item"} reward`;
            hint = reward.item || "Configure item";
        }

        return (
            <>
                <RewardSummaryCard
                    title={title}
                    label={label}
                    hint={hint}
                    hasErrors={hasErrors}
                    usage={usage}
                    showUsage={showUsage}
                    onOpen={() => setOpen(true)}
                    onRemove={onRemove}
                />
                {open && (
                    <RewardDialog
                        open={open}
                        onOpenChange={setOpen}
                        mode="edit"
                        initial={reward}
                        {...getRewardDialogContext(form.state.values, objectiveIndex, rewardIndex)}
                        onSave={(next) => {
                            form.setFieldValue(
                                `objectives[${objectiveIndex}].rewards[${rewardIndex}]` as never,
                                next as never,
                            );
                            // Clear errors the card showed for the old values
                            for (const key of ["item", "count", "balance"]) {
                                form.validateField(`objectives[${objectiveIndex}].rewards[${rewardIndex}].${key}` as never, "change");
                            }
                        }}
                        onRemove={onRemove}
                    />
                )}
            </>
        );
    },
});
