import type { ObjectiveOutObjectiveType } from "@/api/nexuscore/model";
import { TARGET_DEFAULTS } from "@/components/features/quests/config/target-options.ts";
import type { ObjectiveFormValues } from "@/components/features/quests/schemas/quest-form.tsx";

/** A blank objective for the end of a list. */
export function createObjective(objectives: ObjectiveFormValues[], type: ObjectiveOutObjectiveType = "kill"): ObjectiveFormValues {
    let id = objectives.length;
    // Taken when an earlier one was removed
    while (objectives.some(({ objective_id }) => objective_id === id)) id++;
    return {
        objective_id: id,
        order_index: objectives.length,
        description: "",
        display: "",
        logic: "and",
        objective_type: type,
        targets: [TARGET_DEFAULTS[type]()],
        target_count: 0,
        customizations: {},
        rewards: [],
    };
}
