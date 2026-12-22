import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { XIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import type { AdminPlayer } from "@/components/admin/player-row.tsx";
import { INTERACTION_ACTIONS } from "@/components/features/activity/interaction-row.tsx";
import { areaBox, withAreaBox, type InteractionFilters } from "@/components/features/activity/lib/interaction-filters.ts";
import { EditorButton, MapSidePanel } from "@/components/features/map/editor/editor-parts.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { formatNamespacedId } from "@/config/minecraft-options.ts";

const ActivityMap = lazy(() => import("@/components/features/map/activity/activity-map.tsx").then((module) => ({ default: module.ActivityMap })));

const TONES = { grey: "grey", red: "red", violet: "violet" } as const;
/** The page header, the tabs and the space around the map, in px. */
const ABOVE = 212;
/** More rows than anyone reads, and slow to draw. */
const MAX_ROWS = 100;

type PlayerOf = (thornyId: number) => AdminPlayer | undefined;

/** What happened where the map was clicked. */
function PickedPanel({ interactions, playerOf, onClose }: { interactions: InteractionOut[]; playerOf: PlayerOf; onClose: () => void }) {
    const [x, y, z] = interactions[0].coordinates;
    const isOneBlock = interactions.every(({ coordinates }) => coordinates.join() === interactions[0].coordinates.join());
    return (
        <MapSidePanel aria-label="What happened here">
            <div className="flex items-center gap-2 pl-1.5">
                <div className="min-w-0 flex-1">
                    <h3 className="font-sans text-sm leading-5 font-bold text-white">
                        {interactions.length === 1 ? "1 interaction" : `${interactions.length} interactions`}
                    </h3>
                    <p className="text-xs leading-4 text-white/70 tabular-nums">
                        {isOneBlock ? "" : "Around "}
                        {x}, {y}, {z}
                    </p>
                </div>
                <EditorButton size="icon" aria-label="Close" title="Close" onClick={onClose}>
                    <XIcon weight="bold" />
                </EditorButton>
            </div>
            <ul className="flex flex-col gap-1">
                {interactions.slice(0, MAX_ROWS).map(({ interaction_id, thorny_id, type, reference, time }) => {
                    const player = playerOf(thorny_id);
                    return (
                        <li key={interaction_id} className="flex items-center gap-2 rounded-lg bg-white/8 px-2 py-1.5 text-xs leading-4 text-white">
                            <PlayerHead xuid={player?.xuid} name={player?.name ?? ""} size={24} patron={player?.patron} />
                            <div className="min-w-0 flex-1">
                                <p className="flex items-baseline justify-between gap-2">
                                    <Link
                                        to="/admin/players/$thornyId"
                                        params={{ thornyId: `${thorny_id}` }}
                                        className="truncate rounded-sm font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white/70"
                                    >
                                        {player?.name ?? `#${thorny_id}`}
                                    </Link>
                                    <time dateTime={time} title={new Date(time).toLocaleString()} className="shrink-0 text-white/70 tabular-nums">
                                        {format(new Date(time), "MMM d, HH:mm")}
                                    </time>
                                </p>
                                <p className="truncate text-white/80" title={reference}>
                                    {INTERACTION_ACTIONS[type].label} {formatNamespacedId(reference)}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {interactions.length > MAX_ROWS && (
                <p className="px-1.5 text-xs leading-4 text-white/70">The newest {MAX_ROWS} are shown. Zoom in and click again for fewer.</p>
            )}
        </MapSidePanel>
    );
}

interface InteractionsMapProps {
    filters: InteractionFilters;
    onChange: (updates: Partial<InteractionFilters>) => void;
    /** Newest first. */
    interactions: InteractionOut[];
    playerOf: PlayerOf;
    loading: boolean;
    drawing: boolean;
    onDrawingChange: (drawing: boolean) => void;
    /** Of the filters above it, in px. They wrap. */
    controlsHeight: number;
}

/** The Activity log on the map: the same filters, with the area drawn instead of typed. */
export function InteractionsMap({ filters, onChange, interactions, playerOf, loading, drawing, onDrawingChange, controlsHeight }: InteractionsMapProps) {
    const [picked, setPicked] = useState<string[]>([]);
    const marks = useMemo(
        () =>
            interactions.map(({ interaction_id, coordinates, dimension, type }) => ({
                id: `${interaction_id}`,
                coordinates,
                dimension,
                tone: TONES[INTERACTION_ACTIONS[type].tone as keyof typeof TONES] ?? "grey",
            })),
        [interactions],
    );
    const pickedRows = useMemo(() => {
        const ids = new Set(picked);
        return interactions.filter(({ interaction_id }) => ids.has(`${interaction_id}`));
    }, [interactions, picked]);

    // It opens at the results, so it waits for the first ones. Later it stays, also while they change
    const hasOpened = useRef(false);
    if (!loading) hasOpened.current = true;
    const skeleton = <Skeleton className="size-full rounded-xl" />;

    return (
        // As high as what's left of the screen under the tabs and the filters
        <div data-slot="interactions-map" style={{ height: `max(26rem, calc(100dvh - ${ABOVE + controlsHeight}px))` }}>
            {hasOpened.current ? (
                <ClientOnly fallback={skeleton}>
                    <Suspense fallback={skeleton}>
                        <ActivityMap
                            marks={marks}
                            area={areaBox(filters)}
                            onAreaChange={(area, dimension) => onChange(withAreaBox(filters, area, dimension))}
                            drawing={drawing}
                            onDrawingChange={onDrawingChange}
                            picked={picked}
                            onPick={setPicked}
                            dimension={filters.dimensions.length === 1 ? filters.dimensions[0] : undefined}
                            emptyText={loading ? "Loading…" : "Nothing matches these filters."}
                            panel={
                                pickedRows.length > 0 ? (
                                    <PickedPanel interactions={pickedRows} playerOf={playerOf} onClose={() => setPicked([])} />
                                ) : null
                            }
                        />
                    </Suspense>
                </ClientOnly>
            ) : (
                skeleton
            )}
        </div>
    );
}
