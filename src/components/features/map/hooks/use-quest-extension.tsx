import React from "react";

import { useBaseMap, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { useActiveQuests } from "@/components/features/map/hooks/use-active-quests.ts";
import { QUESTS, QuestLayer } from "@/components/features/map/layers/quest-layer.tsx";
import { questPlaces, type ActiveQuest } from "@/components/features/map/lib/quest-spots.ts";

function QuestSpots({ quests, shown }: { quests: ActiveQuest[]; shown: boolean }) {
    const { layer, seenLayerId, isDrawn } = useBaseMap();
    return <QuestLayer quests={quests} visible={shown && layer.id === seenLayerId} drawn={isDrawn(QUESTS)} currentLayer={seenLayerId} />;
}

export interface QuestControls {
    quests: ActiveQuest[];
    shown: boolean;
    toggle: () => void;
}

/** Where the signed-in player's quests send them, with a list of them in the search. */
export function useQuestExtension(): { extension: MapExtension; controls: QuestControls } {
    const quests = useActiveQuests();
    const [hidden, setHidden] = React.useState(false);
    const shown = quests.length > 0 && !hidden;

    return React.useMemo(
        () => ({
            extension: {
                id: QUESTS,
                kinds: [{ id: QUESTS, name: "Quests", image: "", visible: shown }],
                places: quests.flatMap(questPlaces),
                onReveal: ({ kind }) => {
                    if (kind === QUESTS) setHidden(false);
                },
                children: <QuestSpots quests={quests} shown={shown} />,
            },
            controls: { quests, shown, toggle: () => setHidden(shown) },
        }),
        [quests, shown],
    );
}
