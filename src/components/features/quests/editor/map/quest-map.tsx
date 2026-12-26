import React from "react";
import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from "@phosphor-icons/react";

import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { SpotMap, type MapSpot, type PlacedBy, type PlacedSpot } from "@/components/features/map/picker/spot-map.tsx";
import { TARGET_DEFAULTS } from "@/components/features/quests/config/target-options.ts";
import { amend, change, redo, startHistory, undo } from "@/components/features/quests/editor/lib/draft-history.ts";
import {
    addSpot,
    describeSpot,
    placeSpot,
    readSpots,
    removeSpot,
    type QuestDraft,
    type QuestSpot,
    type SpotKind,
} from "@/components/features/quests/editor/lib/quest-spots.ts";
import { SpotPanel, type NewSpot } from "@/components/features/quests/editor/map/spot-panel.tsx";
import type { ObjectiveFormValues } from "@/components/features/quests/schemas/quest-form.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";

const NEW = "new";

function firstRadius(kind: SpotKind): number | null {
    if (kind === "waypoint") return null;
    const target = TARGET_DEFAULTS.visit();
    // 0 gets the map's own first radius
    return kind === "visit" && target.target_type === "visit" ? target.horizontal_radius : 0;
}

function toMapSpot({ id, objective, name, at, y, radius, dimension }: QuestSpot): MapSpot {
    return { id, badge: String(objective + 1), label: name, at, y, radius, dimension };
}

interface QuestMapProps {
    /** The quest when it opens. */
    objectives: ObjectiveFormValues[];
    spotId?: string;
    /** Set to what Esc does. */
    escape: React.RefObject<() => boolean>;
    onHasChanges: (hasChanges: boolean) => void;
    onDone: (objectives: ObjectiveFormValues[]) => void;
}

/** Every spot of a quest on one map, to move them and add more. Nothing reaches the form until it's done. */
export function QuestMap({ objectives, spotId, escape, onHasChanges, onDone }: QuestMapProps) {
    const [history, setHistory] = React.useState(() => startHistory<QuestDraft>({ objectives, dimensions: {} }));
    const [activeId, setActiveId] = React.useState(spotId ?? null);
    const [adding, setAdding] = React.useState<NewSpot | null>(null);
    /** The active spot goes where the next click is. */
    const [isMoving, setIsMoving] = React.useState(false);
    const [addedId, setAddedId] = React.useState<string | null>(null);
    const draft = history.now;
    const spots = React.useMemo(() => readSpots(draft), [draft]);
    const mapSpots = React.useMemo(() => spots.map(toMapSpot), [spots]);
    const active = spots.find(({ id }) => id === activeId) ?? null;
    const [openedOn] = React.useState(() => dimensionLayer((active ?? spots.find(({ at }) => at))?.dimension));

    const hasChanges = history.past.length > 0;
    React.useEffect(() => onHasChanges(hasChanges), [hasChanges, onHasChanges]);

    const update = (next: QuestDraft, by?: string) => setHistory((history) => change(history, next, by));
    const pick = (id: string | null) => {
        setActiveId(id);
        setAdding(null);
        setIsMoving(false);
    };
    const travel = (step: typeof undo) => {
        setHistory(step);
        setAdding(null);
        setIsMoving(false);
    };
    escape.current = () => {
        if (!adding && !active) return false;
        if (adding) setAdding(null);
        else if (isMoving) setIsMoving(false);
        else setActiveId(null);
        return true;
    };

    const handlePlace = (placed: PlacedSpot, by: PlacedBy) => {
        if (adding?.kind) {
            const { draft: next, id } = addSpot(draft, adding.objective, adding.kind, placed);
            update(next, by === "typed" ? `type ${id}` : undefined);
            pick(id);
            setAddedId(id);
            return;
        }
        if (!active) return;
        if (by === "size") {
            setHistory((history) => amend(history, placeSpot(history.now, active, placed)));
            return;
        }
        if (by === "map") setIsMoving(false);
        update(placeSpot(draft, active, placed), by === "typed" ? `type ${active.id}` : undefined);
    };

    // Undo and redo with the keyboard. Text fields have their own
    const latest = React.useRef(travel);
    latest.current = travel;
    React.useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if ((!event.metaKey && !event.ctrlKey) || (event.target as HTMLElement | null)?.closest("input, textarea")) return;
            const key = event.key?.toLowerCase();
            if (key === "z") latest.current(event.shiftKey ? redo : undo);
            else if (key === "y") latest.current(redo);
            else return;
            event.preventDefault();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);

    const newSpot: MapSpot | null = adding?.kind ? { id: NEW, label: "", at: null, radius: firstRadius(adding.kind), dimension: "minecraft:overworld" } : null;
    return (
        <SpotMap
            spots={mapSpots}
            active={newSpot ?? (active && !adding ? toMapSpot(active) : null)}
            clickPlaces={!!newSpot || (!!active && !adding && (isMoving || !active.at))}
            onActivate={pick}
            onPlace={handlePlace}
            title="Quest map"
            doneLabel="Done"
            canFinish={hasChanges}
            onDone={() => onDone(draft.objectives)}
            layer={openedOn}
            corner={
                <EditorPanel role="group" aria-label="History" className="flex-col @3xl:flex-row">
                    <EditorButton size="icon" disabled={!hasChanges} onClick={() => travel(undo)} aria-label="Undo" title="Undo">
                        <ArrowUUpLeftIcon weight="bold" />
                    </EditorButton>
                    <EditorButton size="icon" disabled={history.future.length === 0} onClick={() => travel(redo)} aria-label="Redo" title="Redo">
                        <ArrowUUpRightIcon weight="bold" />
                    </EditorButton>
                </EditorPanel>
            }
            panel={
                <SpotPanel
                    draft={draft}
                    spots={spots}
                    active={adding ? null : active}
                    addedId={addedId}
                    adding={adding}
                    isMoving={isMoving}
                    onMove={setIsMoving}
                    onPick={pick}
                    onAdd={setAdding}
                    onDescribe={(spot, text) => update(describeSpot(draft, spot, text), `text ${spot.id}`)}
                    onRemove={(spot) => {
                        update(removeSpot(draft, spot));
                        pick(null);
                    }}
                />
            }
        />
    );
}
