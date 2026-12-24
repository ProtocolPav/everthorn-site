import { createContext, useContext } from "react";

import type { ObjectiveFormValues } from "@/components/features/quests/schemas/quest-form.tsx";

/** The quest that the map edits. */
interface QuestMapValue {
    getObjectives: () => ObjectiveFormValues[];
    setObjectives: (objectives: ObjectiveFormValues[]) => void;
}

const QuestMapContext = createContext<QuestMapValue | null>(null);

export const QuestMapProvider = QuestMapContext.Provider;

export function useQuestMap(): QuestMapValue {
    const context = useContext(QuestMapContext);
    if (!context) throw new Error("useQuestMap must be used inside <QuestMapProvider>");
    return context;
}
