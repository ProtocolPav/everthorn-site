import {createFormHook} from "@tanstack/react-form";
import {fieldContext, formContext} from "@/hooks/use-form-context.ts";
import {QuestTitleField} from "@/components/features/quests/editor/fields/title.tsx";
import {QuestTypeField} from "@/components/features/quests/editor/fields/quest-type.tsx";
import {QuestTimeField} from "@/components/features/quests/editor/fields/time-range.tsx";
import {QuestDescriptionField} from "@/components/features/quests/editor/fields/description.tsx";
import {QuestTagsField} from "@/components/features/quests/editor/fields/tags.tsx";
import {ObjectiveDescriptionField} from "@/components/features/quests/editor/fields/objective/description.tsx";
import {TargetLogicField} from "@/components/features/quests/editor/fields/target/target-logic.tsx";
import {TargetCountField} from "@/components/features/quests/editor/fields/target/target-count.tsx";
import {ObjectiveDisplayField} from "@/components/features/quests/editor/fields/objective/display.tsx";
import {ObjectiveTypeField} from "@/components/features/quests/editor/fields/objective/objective-type.tsx";
import {NaturalBlocksField} from "@/components/features/quests/editor/fields/customization/natural-blocks-field.tsx";
import {MainhandField} from "@/components/features/quests/editor/fields/customization/mainhand-field.tsx";
import {TimerField} from "@/components/features/quests/editor/fields/customization/timer-field.tsx";
import {MaximumDeathsField} from "@/components/features/quests/editor/fields/customization/maximum-deaths-field.tsx";
import {LocationField} from "@/components/features/quests/editor/fields/customization/location-field.tsx";
import {WaypointField} from "@/components/features/quests/editor/fields/customization/waypoint-field.tsx";

export const {useAppForm: useQuestForm, withForm: withQuestForm} =
    createFormHook({
        fieldContext,
        formContext,
        fieldComponents: {
            QuestTitleField,
            QuestTypeField,
            QuestTimeField,
            QuestDescriptionField,
            QuestTagsField,
            ObjectiveDescriptionField,
            ObjectiveTypeField,
            ObjectiveDisplayField,
            TargetCountField,
            TargetLogicField,
            NaturalBlocksField,
            MainhandField,
            TimerField,
            MaximumDeathsField,
            LocationField,
            WaypointField
        },
        formComponents: {},
    });

