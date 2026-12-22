import React from "react";
import { FrameCornersIcon, SelectionPlusIcon, TrashSimpleIcon } from "@phosphor-icons/react";
import Feature from "ol/Feature";
import { boundingExtent, extend } from "ol/extent";
import { Point } from "ol/geom";
import { fromExtent } from "ol/geom/Polygon";
import PointerInteraction from "ol/interaction/Pointer";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { RFeature, RLayerVector, useOL } from "rlayers";

import { BaseMap } from "@/components/features/map/base-map.tsx";
import { useBaseMap, type MapClick, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { INTERACTIVE_LAYER_PROPS, MARKER_ID } from "@/components/features/map/core/map-interaction-context.tsx";
import { ChoiceButton, EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import {
    boxBetween,
    boxOutline,
    boxSize,
    moveSides,
    sidesAt,
    sidesCursor,
    type AreaBox,
    type BoxSides,
} from "@/components/features/map/lib/area-box.ts";
import { markedBlocks, marksAt, marksElsewhere, type MapMark } from "@/components/features/map/lib/map-marks.ts";
import { openingView } from "@/components/features/map/lib/picker-spot.ts";
import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";
import { ACTIVE_AREA_STYLE, MARK_STYLES, POINTED_MARK_STYLE, createSizeLabelStyle } from "@/components/features/map/lib/styles.tsx";
import { dimensionLayer, layerDimension } from "@/lib/dimensions.ts";

const FIT_MS = 400;
/** Room for the panels when everything has to fit, in px: top, right, bottom, left. */
const FIT_PADDING = [90, 60, 40, 60];
const MARK = "mark:";

interface ActivityMapProps {
    /** Newest first. */
    marks: MapMark[];
    area: AreaBox | null;
    /** The area belongs to the dimension it was drawn in. */
    onAreaChange: (area: AreaBox | null, dimension: string) => void;
    drawing: boolean;
    onDrawingChange: (drawing: boolean) => void;
    /** The marks that were clicked. */
    picked: string[];
    onPick: (ids: string[]) => void;
    /** The only dimension that's asked for. The map goes there. */
    dimension: string | undefined;
    /** Said when there are no marks at all. */
    emptyText: string;
    /** Over the map, about what was picked. */
    panel: React.ReactNode;
}

interface ActivityMapValue extends ActivityMapProps {
    /** While drawing: the first corner. */
    corner: number[] | null;
    /** The area while it's drawn or resized. */
    draft: AreaBox | null;
    setDraft: (area: AreaBox | null) => void;
}

const ActivityMapContext = React.createContext<ActivityMapValue | null>(null);

function useActivityMap(): ActivityMapValue {
    const context = React.useContext(ActivityMapContext);
    if (!context) throw new Error("useActivityMap must be used inside <ActivityMap>");
    return context;
}

/** Every mark. Not as components, because there can be thousands. */
function Marks() {
    const { map } = useOL();
    const { marks, picked } = useActivityMap();
    const { seenLayerId } = useBaseMap();
    const [source] = React.useState(() => new VectorSource());

    React.useEffect(() => {
        const layer = new VectorLayer({ source, zIndex: MAP_LAYER_Z.quests, properties: INTERACTIVE_LAYER_PROPS });
        map.addLayer(layer);
        return () => {
            map.removeLayer(layer);
        };
    }, [map, source]);

    React.useEffect(() => {
        const pointed = new Set(picked);
        const features = markedBlocks(marks, layerDimension(seenLayerId)).map(({ x, z, tone, ids }) => {
            const feature = new Feature(new Point([x + 0.5, z + 0.5]));
            feature.set(MARKER_ID, `${MARK}${ids[0]}`, true);
            feature.setStyle(ids.some((id) => pointed.has(id)) ? POINTED_MARK_STYLE : MARK_STYLES[tone]);
            return feature;
        });
        source.clear(true);
        source.addFeatures(features);
    }, [source, marks, picked, seenLayerId]);

    return null;
}

/** The area, and dragging its sides and corners. */
function Area() {
    const { map } = useOL();
    const value = useActivityMap();
    const { area, draft, drawing } = value;
    const { seenLayerId } = useBaseMap();
    const latest = React.useRef(value);
    latest.current = value;
    const dimensionRef = React.useRef(layerDimension(seenLayerId));
    dimensionRef.current = layerDimension(seenLayerId);
    // The same numbers are somewhere else in another dimension
    const isHere = !value.dimension || value.dimension === dimensionRef.current;
    const isHereRef = React.useRef(isHere);
    isHereRef.current = isHere;

    React.useEffect(() => {
        let sides: BoxSides | null = null;
        let moved: AreaBox | null = null;
        const setCursor = (cursor: string) => {
            const target = map.getTargetElement();
            if (target) target.style.cursor = cursor;
        };
        const grab = (at: number[], event: UIEvent) => {
            const { area, drawing } = latest.current;
            if (!area || drawing || !isHereRef.current) return null;
            return sidesAt(area, at, map.getView().getResolution() ?? 1, (event as PointerEvent).pointerType === "touch");
        };
        const resize = new PointerInteraction({
            handleDownEvent: ({ coordinate, originalEvent }) => {
                if ((originalEvent as PointerEvent).button > 0) return false;
                sides = grab(coordinate, originalEvent);
                moved = null;
                return !!sides;
            },
            handleDragEvent: ({ coordinate }) => {
                const { area, setDraft } = latest.current;
                if (!area || !sides) return;
                moved = moveSides(area, sides, coordinate);
                setDraft(moved);
            },
            handleUpEvent: () => {
                const { onAreaChange, setDraft } = latest.current;
                if (moved && dimensionRef.current) onAreaChange(moved, dimensionRef.current);
                setDraft(null);
                sides = null;
                return false;
            },
            handleMoveEvent: ({ coordinate, originalEvent, dragging }) => {
                if (dragging) return;
                const { corner, drawing, setDraft } = latest.current;
                if (drawing && corner) setDraft(boxBetween(corner, coordinate));
                const near = grab(coordinate, originalEvent);
                if (near) setCursor(sidesCursor(near));
            },
        });
        map.addInteraction(resize);
        return () => {
            map.removeInteraction(resize);
        };
    }, [map]);

    const shown = draft ?? (drawing || !isHere ? null : area);
    if (!shown) return null;
    const outline = boxOutline(shown);
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.players + 1}>
            <RFeature geometry={fromExtent(outline)} style={ACTIVE_AREA_STYLE} />
            {draft && <RFeature geometry={new Point([outline[2], outline[3]])} style={createSizeLabelStyle(boxSize(draft))} />}
        </RLayerVector>
    );
}

/** Goes to the dimension that's filtered on. */
function Travel() {
    const { dimension } = useActivityMap();
    const { layer, showLayer } = useBaseMap();
    const latest = React.useRef({ layer, showLayer });
    latest.current = { layer, showLayer };
    React.useEffect(() => {
        const { layer, showLayer } = latest.current;
        if (dimension && layerDimension(layer.id) !== dimension) showLayer(dimensionLayer(dimension));
    }, [dimension]);
    return null;
}

function Dock() {
    const { marks, area, onAreaChange, drawing, onDrawingChange, corner, emptyText } = useActivityMap();
    const { seenLayerId, showLayer } = useBaseMap();
    const dimension = layerDimension(seenLayerId);
    const elsewhere = marksElsewhere(marks, dimension);
    const hint = drawing ? (corner ? "Click the opposite corner." : "Click the first corner of the area.") : marks.length === 0 ? emptyText : null;
    return (
        <>
            <EditorPanel role="group" aria-label="Area">
                <ChoiceButton
                    icon={SelectionPlusIcon}
                    label={area ? "Draw again" : "Draw area"}
                    pressed={drawing}
                    onClick={() => onDrawingChange(!drawing)}
                />
                {area && !drawing && (
                    <ChoiceButton icon={TrashSimpleIcon} label="Remove area" onClick={() => onAreaChange(null, dimension ?? "minecraft:overworld")} />
                )}
            </EditorPanel>
            {hint && (
                <EditorPanel role="status" className="px-3 py-2 text-xs leading-4 text-white">
                    {hint}
                </EditorPanel>
            )}
            {!drawing && elsewhere.length > 0 && (
                <EditorPanel role="group" aria-label="In other dimensions">
                    {elsewhere.map(({ dimension, label, count }) => (
                        <EditorButton key={dimension} className="h-8 px-2.5" onClick={() => showLayer(dimensionLayer(dimension))}>
                            {count} in {label === "The End" ? label : `the ${label}`}
                        </EditorButton>
                    ))}
                </EditorPanel>
            )}
        </>
    );
}

function FitButton() {
    const { map } = useOL();
    const { marks, area } = useActivityMap();
    const { seenLayerId } = useBaseMap();
    const blocks = markedBlocks(marks, layerDimension(seenLayerId));
    if (blocks.length === 0 && !area) return null;
    const fit = () => {
        const extent = boundingExtent(blocks.map(({ x, z }) => [x, z]));
        if (area) extend(extent, boxOutline(area));
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        map.getView().cancelAnimations();
        map.getView().fit(extent, { padding: FIT_PADDING, maxZoom: fromLegacyZoom(2), duration: isCalm ? 0 : FIT_MS });
    };
    return (
        <EditorPanel>
            <EditorButton size="icon" aria-label="Show all results" title="Show all results" onClick={fit}>
                <FrameCornersIcon weight="bold" />
            </EditorButton>
        </EditorPanel>
    );
}

function Panel() {
    return useActivityMap().panel;
}

/** Lets clicks, which the map handles, know which dimension is shown. */
function SeenDimension({ to }: { to: React.RefObject<string | undefined> }) {
    const { seenLayerId } = useBaseMap();
    React.useEffect(() => {
        to.current = layerDimension(seenLayerId);
    }, [to, seenLayerId]);
    return null;
}

/** The full map with what happened on it, and an area to draw. It needs the browser, so load it with `lazy`. */
export function ActivityMap(props: ActivityMapProps) {
    const { marks, area, onAreaChange, drawing, onDrawingChange, onPick, dimension } = props;
    const [corner, setCorner] = React.useState<number[] | null>(null);
    const [draft, setDraft] = React.useState<AreaBox | null>(null);
    const seen = React.useRef<string | undefined>(undefined);

    // Started or stopped
    React.useEffect(() => {
        setCorner(null);
        setDraft(null);
        if (!drawing) return;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onDrawingRef.current(false);
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [drawing]);
    const onDrawingRef = React.useRef(onDrawingChange);
    onDrawingRef.current = onDrawingChange;

    const handleClick = ({ at, markerId, isGroup, resolution }: MapClick) => {
        if (drawing) {
            if (!corner) {
                setCorner(at);
                setDraft(boxBetween(at, at));
                return true;
            }
            onAreaChange(boxBetween(corner, at), seen.current ?? "minecraft:overworld");
            onDrawingChange(false);
            return true;
        }
        if (markerId?.startsWith(MARK)) {
            onPick(marksAt(marks, seen.current, at, resolution));
            return true;
        }
        onPick([]);
        // Pins and groups still open
        return !markerId && !isGroup;
    };
    const latest = React.useRef({ handleClick, drawing });
    latest.current = { handleClick, drawing };

    // Made once: the map draws every pin again with a new extension
    const [map] = React.useState(() => {
        const layer = dimensionLayer(dimension ?? marks[0]?.dimension);
        const results = markedBlocks(marks, layerDimension(layer)).map(({ x, z }) => ({ x, z, radius: 0 }));
        const spot = area
            ? {
                  x: Math.round((area.west + area.east) / 2),
                  z: Math.round((area.north + area.south) / 2),
                  radius: Math.max(area.east - area.west, area.south - area.north, 2) / 2,
              }
            : null;
        const extension: MapExtension = {
            id: "activity",
            dock: <Dock />,
            corner: <FitButton />,
            children: (
                <>
                    <SeenDimension to={seen} />
                    <Travel />
                    <Marks />
                    <Area />
                    <Panel />
                </>
            ),
            onClick: (click) => latest.current.handleClick(click),
            cursor: () => (latest.current.drawing ? "crosshair" : undefined),
        };
        return <BaseMap start={{ ...openingView(spot, results), layer }} extensions={[extension]} />;
    });

    return (
        <ActivityMapContext value={{ ...props, corner, draft, setDraft }}>
            <div data-slot="activity-map" className="relative isolate size-full overflow-hidden rounded-xl [&_.ol-viewport]:isolate">
                {map}
            </div>
        </ActivityMapContext>
    );
}
