import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { RewardDialog } from "@/components/features/quests/editor/fields/reward/reward-dialog.tsx";
import { getRewardDialogContext } from "@/components/features/quests/editor/fields/reward/reward-dialog-context.ts";
import { withQuestForm } from "@/components/features/quests/editor/quest-form.ts";
import { Button } from "@/components/ui/button.tsx";
import type { QuestFormValues } from "@/components/features/quests/schemas/quest-form.tsx";

/** The "Add" button next to an objective's Rewards heading. Opens the reward dialog. */
export const RewardSelect = withQuestForm({
    defaultValues: {} as QuestFormValues,
    props: { objectiveIndex: 0 },

    render: function Render({ form, objectiveIndex }) {
        const [open, setOpen] = useState(false);

        return (
            <>
                <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    className="w-fit text-muted-foreground"
                    onClick={() => setOpen(true)}
                >
                    <PlusIcon />
                    Add
                </Button>

                {open && (
                    <RewardDialog
                        open={open}
                        onOpenChange={setOpen}
                        mode="add"
                        {...getRewardDialogContext(form.state.values, objectiveIndex)}
                        onSave={(reward) => {
                            const current = form.state.values.objectives[objectiveIndex]?.rewards ?? [];
                            form.setFieldValue(`objectives[${objectiveIndex}].rewards` as never, [...current, reward] as never);
                        }}
                    />
                )}
            </>
        );
    },
});
