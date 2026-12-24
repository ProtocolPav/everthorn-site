import { lazy, useRef, useState, type ReactNode } from "react";

import { MapButton, MapDialog } from "@/components/features/map/picker/map-dialog.tsx";
import { useQuestMap } from "@/components/features/quests/editor/map/quest-map-context.ts";

// The map needs the browser, and is a lot to load for a form
const QuestMap = lazy(() => import("@/components/features/quests/editor/map/quest-map.tsx").then((m) => ({ default: m.QuestMap })));

interface QuestMapButtonProps {
    /** The spot to start with, by its place in the form. */
    spotId?: string;
    /** Opens it. Otherwise a button for a CoordinateInput's addon slot. */
    trigger?: ReactNode;
}

/** Opens the map with every spot of the quest. */
export function QuestMapButton({ spotId, trigger }: QuestMapButtonProps) {
    const { getObjectives, setObjectives } = useQuestMap();
    const [open, setOpen] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const escape = useRef<() => boolean>(() => false);

    return (
        <MapDialog
            trigger={trigger ?? <MapButton />}
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                setHasChanges(false);
            }}
            hasChanges={hasChanges}
            onEscape={() => escape.current()}
        >
            <QuestMap
                objectives={getObjectives()}
                spotId={spotId}
                escape={escape}
                onHasChanges={setHasChanges}
                onDone={(objectives) => {
                    setObjectives(objectives);
                    setOpen(false);
                    setHasChanges(false);
                }}
            />
        </MapDialog>
    );
}
