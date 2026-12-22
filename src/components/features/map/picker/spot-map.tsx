import React from "react";
import { Circle, LineString, Point } from "ol/geom";
import PointerInteraction from "ol/interaction/Pointer";
import { RFeature, RLayerVector, useOL } from "rlayers";

import { DialogClose, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { BaseMap } from "@/components/features/map/base-map.tsx";
import { DEFAULT_LAYERS } from "@/components/features/map/config/map-defaults.ts";
import { useBaseMap, type MapClick, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { SPOT } from "@/components/features/map/lib/map-search.ts";
import {
    FIRST_RADIUS,
    areaAt,
    blockAt,
    canResize,
    edgeTowards,
    grabAt,
    middleOf,
    nearestSpot,
    openingView,
    radiusTo,
    resizeCursor,
    type PickedSpot,
} from "@/components/features/map/lib/picker-spot.ts";
import {
    ACTIVE_AREA_STYLE,
    ACTIVE_RING_STYLE,
    RADIUS_LINE_STYLE,
    SPOT_AREA_STYLE,
    createRadiusLabelStyle,
    createSpotBadgeStyle,
    createSpotNameStyle,
    ensureMapFonts,
} from "@/components/features/map/lib/styles.tsx";
import { applyPastedCoordinates } from "@/lib/coordinates.ts";
import { dimensionLabel, dimensionLayer, layerDimension } from "@/lib/dimensions.ts";
import { cn } from "@/lib/utils.ts";

const MOVE_MS = 400;
/** A second click this close to the middle keeps the first radius, in px. */
const DOUBLE_CLICK_PX = 6;

/** A block, or a block and the area around it. */
export interface MapSpot {
    id: string;
    /** Its name on the map. */
    label: string;
    /** `null` when it has no place yet. */
    at: { x: number; z: number } | null;
    y?: number;
    /** In blocks, or `null` for a single block. An area without one yet gets a first radius. */
    radius: number | null;
    /** Minecraft dimension id, e.g. minecraft:overworld. */
    dimension: string;
    /** A number on its block. */
    badge?: string;
}

export interface PlacedSpot {
    x: number;
    y: number;
    z: number;
    /** 0 for a single block. */
    radius: number;
    dimension: string;
}

/** Placed on the map, typed, or given its size right after it was placed. */
export type PlacedBy = "map" | "typed" | "size";

interface SpotMapProps {
    /** Every spot, with or without the active one. */
    spots: MapSpot[];
    /** The one that can be placed, moved and resized. */
    active: MapSpot | null;
    /** Another spot was clicked, or none (`null`). */
    onActivate?: (id: string | null) => void;
    /** A click puts the active spot there. Otherwise clicks pick one, and it can only be dragged. */
    clickPlaces: boolean;
    onPlace: (placed: PlacedSpot, by: PlacedBy) => void;
    title: string;
    doneLabel: string;
    canFinish: boolean;
    onDone: () => void;
    /** The layer it opens on. */
    layer: string;
    /** A panel over the map, which then shows the hint and the numbers itself. */
    panel?: React.ReactNode;
    /** Buttons in the top right corner. */
    corner?: React.ReactNode;
    className?: string;
}

interface Sizing extends PickedSpot {
    /** Where the mouse is. `null` until it moves. */
    towards: number[] | null;
}

interface SpotMapValue extends SpotMapProps {
    /** While the active spot is dragged, where it is right now. */
    dragged: PickedSpot | null;
    setDragged: (spot: PickedSpot | null) => void;
    /** A new area gets its size from the mouse, until the next click. */
    sizing: Sizing | null;
    /** The mouse moved while that's going on. */
    sizeTo: (at: number[]) => void;
    /** What the last press was made with. */
    pointer: React.RefObject<string>;
    place: (at: { x: number; y?: number; z: number; radius?: number; dimension?: string }, by?: PlacedBy) => void;
}

const SpotMapContext = React.createContext<SpotMapValue | null>(null);

function useSpotMap(): SpotMapValue {
    const context = React.useContext(SpotMapContext);
    if (!context) throw new Error("useSpotMap must be used inside <SpotMap>");
    return context;
}

/** The active spot, if it's in the dimension that can be seen. */
function useActiveHere(): PickedSpot | null {
    const { active, dragged, sizing } = useSpotMap();
    const { seenLayerId } = useBaseMap();
    if (!active?.at || active.dimension !== layerDimension(seenLayerId)) return null;
    return dragged ?? sizing ?? { ...active.at, radius: active.radius ?? 0 };
}

/** How to change the active spot right now. */
export function SpotHint() {
    const { active, clickPlaces, sizing } = useSpotMap();
    const { map } = useOL();
    const [resolution, setResolution] = React.useState(() => map.getView().getResolution() ?? 1);
    React.useEffect(() => {
        const update = () => setResolution(map.getView().getResolution() ?? 1);
        map.on("moveend", update);
        return () => map.un("moveend", update);
    }, [map]);
    const isHere = !!useActiveHere();
    if (!active) return "Click a spot to edit it.";
    if (sizing) return "Move the mouse to set its size, then click.";
    if (clickPlaces && (!active.at || isHere)) return "Click the map where it should go. Click a pin to use its exact spot.";
    if (!isHere) return `It's in ${active.dimension === "minecraft:the_end" ? "" : "the "}${dimensionLabel(active.dimension)}, which isn't shown now.`;
    if (active.radius && !canResize(active.radius, resolution)) return "Drag it on the map to move it. Zoom in to resize it.";
    return active.radius === null ? "Drag it on the map to move it." : "On the map, drag the middle to move it or the edge to resize it.";
}

/** The spots that aren't active. */
function OtherSpots() {
    const { spots, active } = useSpotMap();
    const { seenLayerId } = useBaseMap();
    const [, setFontsLoaded] = React.useState(false);
    const layerRef = React.useRef<RLayerVector>(null);
    // Names that would overlap leave each other out
    React.useEffect(() => layerRef.current?.ol.setDeclutter(true), []);

    // Labels are drawn on a canvas, so redraw them once the Minecraft font is ready
    React.useEffect(() => {
        let cancelled = false;
        void ensureMapFonts().then(() => !cancelled && setFontsLoaded(true));
        return () => {
            cancelled = true;
        };
    }, []);

    const shown = spots.filter(({ id, at, dimension }) => at && id !== active?.id && dimension === layerDimension(seenLayerId));
    const isSamePlace = (a: MapSpot, b: MapSpot) => a.at?.x === b.at?.x && a.at?.z === b.at?.z;
    return (
        <RLayerVector ref={layerRef} zIndex={MAP_LAYER_Z.players + 1}>
            {shown.map((spot, i) => {
                const { id, at, radius } = spot;
                if (!at) return null;
                // Spots on the same block share one name
                const isFirst = shown.findIndex((other) => isSamePlace(other, spot)) === i;
                const label = shown.filter((other) => isSamePlace(other, spot)).map((other) => other.label).join(", ");
                return (
                    <React.Fragment key={id}>
                        {!!radius && <RFeature geometry={new Circle(middleOf(at), radius)} style={SPOT_AREA_STYLE} />}
                        {isFirst && <RFeature geometry={new Point(middleOf(at))} style={[createSpotBadgeStyle(spot.badge ?? "", false), createSpotNameStyle(label)]} />}
                    </React.Fragment>
                );
            })}
        </RLayerVector>
    );
}

/** The spot that can be dragged by its middle and resized by its edge. */
function ActiveSpot() {
    const { map } = useOL();
    const { active, spots, setDragged, place, clickPlaces, sizing, sizeTo, pointer } = useSpotMap();
    const { seenLayerId } = useBaseMap();
    const spot = useActiveHere();
    /** Where the pointer drags the edge. */
    const [resizing, setResizing] = React.useState<number[] | null>(null);
    const latest = React.useRef({ spot, active, spots, setDragged, place, seenLayerId, clickPlaces, sizing, sizeTo, pointer });
    latest.current = { spot, active, spots, setDragged, place, seenLayerId, clickPlaces, sizing, sizeTo, pointer };

    React.useEffect(() => {
        let grabbed: "middle" | "edge" | null = null;
        // From the pointer to the middle of the block, so it doesn't jump when it's grabbed
        let offset = [0, 0];
        let moved: PickedSpot | null = null;
        const resolution = () => map.getView().getResolution() ?? 1;
        const partAt = (at: number[], event: UIEvent) => {
            const { spot } = latest.current;
            return spot && grabAt(spot, at, resolution(), (event as PointerEvent).pointerType === "touch");
        };
        const setCursor = (cursor: string) => {
            const target = map.getTargetElement();
            if (target) target.style.cursor = cursor;
        };

        const drag = new PointerInteraction({
            handleDownEvent: ({ coordinate, originalEvent }) => {
                const { spot, sizing, pointer } = latest.current;
                pointer.current = (originalEvent as PointerEvent).pointerType;
                // The click sets the size, and dragging still moves the map
                if ((originalEvent as PointerEvent).button > 0 || sizing) return false;
                grabbed = partAt(coordinate, originalEvent);
                if (!spot || !grabbed) return false;
                const [x, z] = middleOf(spot);
                offset = [x - coordinate[0], z - coordinate[1]];
                moved = null;
                setResizing(grabbed === "edge" ? coordinate : null);
                setCursor(grabbed === "edge" ? resizeCursor(spot, coordinate) : "grabbing");
                return true;
            },
            handleDragEvent: ({ coordinate: [x, z] }) => {
                const { spot, setDragged } = latest.current;
                if (!spot) return;
                moved = grabbed === "edge" ? { ...spot, radius: radiusTo(spot, [x, z]) } : { ...spot, ...blockAt([x + offset[0], z + offset[1]]) };
                setDragged(moved);
                if (grabbed === "edge") {
                    setResizing([x, z]);
                    setCursor(resizeCursor(spot, [x, z]));
                }
            },
            handleUpEvent: () => {
                setResizing(null);
                if (grabbed === "middle") setCursor("grab");
                grabbed = null;
                // One change for the whole drag
                if (moved) latest.current.place(moved);
                latest.current.setDragged(null);
                return false;
            },
            handleMoveEvent: ({ coordinate, originalEvent, dragging }) => {
                if (dragging) return;
                const { spot, spots, active, seenLayerId, clickPlaces, sizing, sizeTo } = latest.current;
                if (spot && sizing) {
                    sizeTo(coordinate);
                    setCursor(resizeCursor(spot, coordinate));
                    return;
                }
                const dimension = layerDimension(seenLayerId);
                const part = partAt(coordinate, originalEvent);
                if (spot && part) setCursor(part === "edge" ? resizeCursor(spot, coordinate) : "grab");
                else if (nearestSpot(spots, active?.id, dimension, coordinate, resolution())) setCursor("pointer");
                else if (!clickPlaces && (areaAt(spots, dimension, coordinate)?.id ?? active?.id) !== active?.id) setCursor("pointer");
            },
        });
        map.addInteraction(drag);
        return () => {
            map.removeInteraction(drag);
        };
    }, [map]);

    if (!spot) return null;
    const middle = middleOf(spot);
    const { radius } = spot;
    const towards = resizing ?? sizing?.towards;
    const edge = towards && edgeTowards(spot, towards);
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.players + 2}>
            {radius > 0 && (
                <>
                    <RFeature geometry={new Circle(middle, radius)} style={ACTIVE_AREA_STYLE} />
                    {edge && <RFeature geometry={new LineString([middle, edge])} style={RADIUS_LINE_STYLE} />}
                    {edge && <RFeature geometry={new Point(edge)} style={createRadiusLabelStyle(radius)} />}
                </>
            )}
            {/* Too small to see around its middle, it gets the ring of a single block */}
            <RFeature geometry={new Point(middle)} style={(_, resolution) => (canResize(radius, resolution) ? [] : ACTIVE_RING_STYLE)} />
            <RFeature geometry={new Point(middle)} style={createSpotBadgeStyle(active?.badge ?? "", true)} />
        </RLayerVector>
    );
}

/** What panels cover, in px: on the left on wide maps, else at the bottom. */
const PANEL = { wide: 576, width: 300, share: 0.42 };

function useGoTo() {
    const { map } = useOL();
    const { panel } = useSpotMap();
    return (x: number, z: number) => {
        const view = map.getView();
        const [width, height] = map.getSize() ?? [0, 0];
        const isWide = width >= PANEL.wide;
        const [left, bottom] = !panel ? [0, height] : isWide ? [PANEL.width, height] : [0, height * (1 - PANEL.share)];
        // Before the first frame there are no pixels yet
        const [px, py] = map.getPixelFromCoordinate([x, z]) ?? [-1, -1];
        if (px > left && px < width && py > 0 && py < bottom) return;
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        view.cancelAnimations();
        view.animate({ center: [x, z], duration: isCalm ? 0 : MOVE_MS });
    };
}

/** Goes to a spot that was picked in a list. */
function Camera() {
    const { map } = useOL();
    const { active } = useSpotMap();
    const { layer, showLayer } = useBaseMap();
    const goTo = useGoTo();
    const latest = React.useRef({ active, layer, showLayer, goTo });
    latest.current = { active, layer, showLayer, goTo };
    const shown = React.useRef(active?.id);

    React.useEffect(() => {
        if (shown.current === active?.id) return;
        shown.current = active?.id;
        const { active: next, layer, showLayer, goTo } = latest.current;
        if (!next?.at) return;
        if (next.dimension === layerDimension(layer.id)) {
            goTo(next.at.x, next.at.z);
            return;
        }
        // Flying makes no sense between dimensions
        map.getView().cancelAnimations();
        map.getView().setCenter([next.at.x, next.at.z]);
        showLayer(dimensionLayer(next.dimension));
    }, [map, active?.id]);
    return null;
}

interface NumberBoxProps {
    label: string;
    name: string;
    value: number | undefined;
    onChange: (value: number) => void;
    onPaste?: (event: React.ClipboardEvent<HTMLInputElement>) => void;
    inputMode?: "text" | "numeric";
    /** The colour of the label. */
    className?: string;
    /** After the number. */
    suffix?: string;
    /** The room for the number. */
    width: string;
}

/** A number that can be typed. Halfway through ("-"), the last whole one counts. */
function NumberBox({ label, name, value, onChange, onPaste, inputMode = "text", className, suffix, width }: NumberBoxProps) {
    // Only as long as the value isn't changed on the map
    const [typed, setTyped] = React.useState<{ text: string; value: number | undefined } | null>(null);
    return (
        <label className="flex h-9 min-w-0 items-center gap-1.5 rounded-lg bg-white/8 pl-2.5 font-minecraft-seven text-xs text-white focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-white/70">
            <span className={className}>{label}</span>
            <input
                type="text"
                aria-label={name}
                inputMode={inputMode}
                autoComplete="off"
                maxLength={7}
                placeholder="–"
                value={typed && typed.value === value ? typed.text : (value ?? "")}
                onPaste={onPaste}
                onChange={(event) => {
                    const text = event.target.value;
                    const next = text.trim() === "" ? NaN : Number(text);
                    setTyped({ text, value: Number.isFinite(next) ? next : value });
                    if (Number.isFinite(next)) onChange(next);
                }}
                onBlur={() => setTyped(null)}
                // Phones zoom the page in on text smaller than 16px
                className={cn("h-full bg-transparent pr-1.5 tabular-nums outline-none select-text placeholder:text-white/50 pointer-coarse:text-base", width)}
            />
            {suffix && <span className={cn("pr-2.5", className)}>{suffix}</span>}
        </label>
    );
}

/** The exact numbers of the active spot. As one row, or `wide` in a panel. */
export function SpotNumbers({ wide = false }: { wide?: boolean }) {
    const { active, dragged: moving, sizing, place } = useSpotMap();
    const dragged = moving ?? sizing;
    const goTo = useGoTo();
    // With only one of the two typed there's no spot yet
    const [typed, setTyped] = React.useState<{ id: string; x?: number; y?: number; z?: number } | null>(null);
    if (!active) return null;
    const half: { x?: number; y?: number; z?: number } = typed?.id === active.id ? typed : { y: active.y };
    const { x, y, z } = active.at ? { y: active.y, ...(dragged ?? active.at) } : half;
    const radius = dragged?.radius ?? active.radius;

    const change = (part: { x?: number; y?: number; z?: number }) => {
        const next = { x, y, z, ...part };
        if (next.x === undefined || next.z === undefined) {
            setTyped({ ...next, id: active.id });
            return;
        }
        setTyped(null);
        // Typing doesn't change where a spot is that's in another dimension
        place({ x: next.x, y: next.y, z: next.z, dimension: active.at ? active.dimension : undefined }, "typed");
        goTo(next.x, next.z);
    };
    const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
        const pasted = applyPastedCoordinates(event.clipboardData.getData("text"), [undefined, y, undefined]);
        if (!pasted) return;
        event.preventDefault();
        change({ x: pasted[0], y: pasted[1], z: pasted[2] });
    };

    const room = (inRow: string) => (wide ? "w-full min-w-0 flex-1" : inRow);
    return (
        <div role="group" aria-label="Position" className={wide ? "grid grid-cols-3 gap-1" : "contents"}>
            <NumberBox label="X" name="X coordinate" value={x} onChange={(x) => change({ x })} onPaste={handlePaste} className="text-red-400" width={room("w-10")} />
            <NumberBox label="Y" name="Y coordinate" value={y} onChange={(y) => change({ y })} onPaste={handlePaste} className="text-emerald-400" width={room("w-8")} />
            <NumberBox label="Z" name="Z coordinate" value={z} onChange={(z) => change({ z })} onPaste={handlePaste} className="text-sky-400" width={room("w-10")} />
            {active.radius !== null && (
                <div className={wide ? "col-span-3" : "contents"}>
                    <NumberBox
                        label={wide ? "within" : "Radius"}
                        suffix={wide ? "blocks horizontally" : undefined}
                        name="Radius in blocks"
                        inputMode="numeric"
                        value={radius || undefined}
                        onChange={(radius) => active.at && radius > 0 && place({ ...active.at, y: active.y, radius, dimension: active.dimension }, "typed")}
                        className="shrink-0 text-white/70"
                        width={wide ? "w-10" : "w-8"}
                    />
                </div>
            )}
        </div>
    );
}

/** The exact numbers, and the buttons to finish. */
function SpotDock() {
    const { title, doneLabel, canFinish, onDone, panel } = useSpotMap();
    return (
        <>
            <EditorPanel
                role="group"
                aria-label={title}
                // Next to the control bar, so it wraps before it gets there
                className="max-w-full flex-wrap @4xl:max-w-[calc(100cqw-540px)] @4xl:justify-center"
                onKeyDown={(event) => {
                    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
                    event.preventDefault();
                    if (canFinish) onDone();
                }}
            >
                {!panel && <SpotNumbers />}
                <DialogClose asChild>
                    <EditorButton className="h-9 px-3">Cancel</EditorButton>
                </DialogClose>
                <EditorButton
                    disabled={!canFinish}
                    onClick={onDone}
                    className="h-9 bg-white px-3 text-black hover:bg-white/90 hover:text-black dark:hover:bg-white/90"
                >
                    {doneLabel}
                </EditorButton>
            </EditorPanel>
            {!panel && (
                <EditorPanel className="max-w-full flex-wrap items-baseline gap-x-2 px-3 py-2">
                    <DialogTitle className="text-xs leading-4 font-bold text-white">{title}</DialogTitle>
                    <DialogDescription className="text-xs leading-4 text-white/80">
                        <SpotHint />
                    </DialogDescription>
                </EditorPanel>
            )}
        </>
    );
}

function Panel() {
    return useSpotMap().panel;
}

function Corner() {
    return useSpotMap().corner;
}

/** Lets clicks, which the map handles, use what's on it. */
function Connect({ to }: { to: React.RefObject<ReturnType<typeof useBaseMap> | null> }) {
    const baseMap = useBaseMap();
    React.useEffect(() => {
        to.current = baseMap;
    });
    return null;
}

/** The full map with spots to place on it. Who uses it keeps the spots. It needs the browser, so load it with `lazy`. */
export function SpotMap(props: SpotMapProps) {
    const { spots, active, onActivate, clickPlaces, onPlace, layer, className } = props;
    const [dragged, setDragged] = React.useState<PickedSpot | null>(null);
    const [sizing, setSizing] = React.useState<Sizing | null>(null);
    const pointer = React.useRef("mouse");
    const isSizing = !!sizing;
    const hasActive = !!active;

    // Undone, or back to the list
    React.useEffect(() => {
        if (!hasActive) setSizing(null);
    }, [hasActive]);

    // Esc keeps the first size. Before the dialog gets it, which would close
    React.useEffect(() => {
        if (!isSizing) return;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            setSizing(null);
        };
        window.addEventListener("keydown", handleKey, { capture: true });
        return () => window.removeEventListener("keydown", handleKey, { capture: true });
    }, [isSizing]);

    const baseMap = React.useRef<ReturnType<typeof useBaseMap> | null>(null);
    const shownLayer = () => baseMap.current?.layer.id ?? layer;

    const place: SpotMapValue["place"] = ({ x, y, z, radius, dimension }, by = "map") => {
        if (!active) return;
        setSizing(null);
        const onLayer = shownLayer();
        // The map only knows a rough height for each layer
        const height = DEFAULT_LAYERS.find(({ id }) => id === onLayer)?.height ?? 0;
        const placed = {
            x,
            y: y ?? active.y ?? height,
            z,
            radius: active.radius === null ? 0 : radius || active.radius || FIRST_RADIUS,
            dimension: dimension ?? layerDimension(onLayer) ?? active.dimension,
        };
        onPlace(placed, by);
        // A finger has nothing to follow until it touches again, so there the edge is dragged
        const isNew = !active.at || !active.radius;
        if (by === "map" && isNew && active.radius !== null && pointer.current !== "touch") {
            setSizing({ x: placed.x, z: placed.z, radius: placed.radius, towards: null });
        }
    };

    const sizeTo = (at: number[]) => setSizing((spot) => spot && { ...spot, radius: radiusTo(spot, at), towards: at });

    const handleClick = ({ at, markerId, isGroup, resolution }: MapClick) => {
        if (active?.at && sizing) {
            const [x, z] = middleOf(sizing);
            const isDoubleClick = Math.hypot(at[0] - x, at[1] - z) / resolution < DOUBLE_CLICK_PX;
            if (isDoubleClick) setSizing(null);
            else place({ x: sizing.x, y: active.y, z: sizing.z, radius: radiusTo(sizing, at), dimension: active.dimension }, "size");
            return true;
        }
        // Opens it, to get to the pins inside
        if (isGroup) return false;
        const dimension = layerDimension(shownLayer());
        // It was grabbed, and not moved
        if (active?.at && active.dimension === dimension && grabAt({ ...active.at, radius: active.radius ?? 0 }, at, resolution)) return true;
        const other = nearestSpot(spots, active?.id, dimension, at, resolution);
        if (!clickPlaces) {
            const next = other ?? areaAt(spots, dimension, at);
            // Its own area. And without one to leave, this is about what's on the map
            if (!next && !active) return false;
            onActivate?.(next?.id ?? null);
            return true;
        }
        const { projects = [], pins = [] } = baseMap.current ?? {};
        const built =
            projects.find(({ project_id }) => markerId === `project:${project_id}`) ?? pins.find(({ id }) => markerId === `pin:${id}`);
        if (other?.at) place({ ...other.at, y: other.y });
        else if (built) place({ x: built.coordinates[0], y: built.coordinates[1], z: built.coordinates[2] });
        else place(blockAt(at));
        return true;
    };
    const latest = React.useRef({ clickPlaces, place, handleClick });
    latest.current = { clickPlaces, place, handleClick };

    // Made once: the map draws every pin again with a new extension, which is too slow while dragging
    const [map] = React.useState(() => {
        const toPicked = ({ at, radius }: MapSpot): PickedSpot[] => (at ? [{ ...at, radius: radius ?? 0 }] : []);
        const here = spots.filter(({ dimension }) => dimension === layerDimension(layer)).flatMap(toPicked);
        const extension: MapExtension = {
            id: "spots",
            dock: <SpotDock />,
            corner: <Corner />,
            children: (
                <>
                    <Connect to={baseMap} />
                    <Camera />
                    <OtherSpots />
                    <ActiveSpot />
                    <Panel />
                </>
            ),
            onClick: (click) => latest.current.handleClick(click),
            // Coordinates typed in the search
            onReveal: (found) => found.kind === SPOT && latest.current.clickPlaces && latest.current.place(found),
            cursor: () => (latest.current.clickPlaces ? "crosshair" : undefined),
        };
        return <BaseMap start={{ ...openingView(active ? (toPicked(active)[0] ?? null) : null, here), layer }} extensions={[extension]} />;
    });

    return (
        <SpotMapContext value={{ ...props, dragged, setDragged, sizing, sizeTo, pointer, place }}>
            <div data-slot="spot-map" className={cn("relative isolate size-full overflow-hidden [&_.ol-viewport]:isolate", className)}>
                {map}
            </div>
        </SpotMapContext>
    );
}
