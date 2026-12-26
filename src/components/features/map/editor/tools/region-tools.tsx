import React from "react";
import { RFeature, RLayerVector, ROverlay, useOL } from "rlayers";
import Collection from "ol/Collection";
import { containsCoordinate } from "ol/extent";
import Feature from "ol/Feature";
import { MultiPolygon, Point, type Polygon } from "ol/geom";
import DoubleClickZoom from "ol/interaction/DoubleClickZoom";
import Draw from "ol/interaction/Draw";
import Modify from "ol/interaction/Modify";
import Snap from "ol/interaction/Snap";
import Translate from "ol/interaction/Translate";
import { toast } from "sonner";

import { nextRegionColour } from "@/components/features/map/config/region-colours.ts";
import { NEW_REGION } from "@/components/features/map/config/region-looks.ts";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { DRAWING_STYLE, EDITED_STYLE, GRAB_STYLE, nameHandleStyle, NOTHING, OUTLINE_STYLE } from "@/components/features/map/editor/tools/region-styles.ts";
import { useMapRegions } from "@/components/features/map/hooks/use-map-regions.ts";
import { addPart, cornersOf, cutHole, fromPolygons, liesIn, sameParts, toPolygons } from "@/components/features/map/lib/region-shape.ts";
import type { Corner, Region } from "@/components/features/map/types";

/** Regions are only on this layer. */
export const REGION_LAYER = "overworld";

/** New corners stick to the outlines of these regions. They're only drawn while the regions are hidden. */
function Outlines({ regions }: { regions: Region[] }) {
    const { map } = useOL();
    const { isDrawn } = useBaseMap();
    const outlines = React.useMemo(() => regions.map(({ parts }) => new Feature(new MultiPolygon(toPolygons(parts)))), [regions]);

    React.useEffect(() => {
        const snap = new Snap({ features: new Collection(outlines) });
        map.addInteraction(snap);
        // It has to be the last one, to move the pointer before the others see it
        const stayLast = () => {
            const interactions = map.getInteractions();
            if (interactions.item(interactions.getLength() - 1) === snap) return;
            interactions.un("add", stayLast);
            interactions.remove(snap);
            interactions.push(snap);
            interactions.on("add", stayLast);
        };
        map.getInteractions().on("add", stayLast);
        return () => {
            map.getInteractions().un("add", stayLast);
            map.removeInteraction(snap);
        };
    }, [map, outlines]);

    if (isDrawn("regions")) return null;
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.outlines}>
            {outlines.map((outline, i) => (
                <RFeature key={regions[i].id} geometry={outline.getGeometry()} style={OUTLINE_STYLE} />
            ))}
        </RLayerVector>
    );
}

/** The corners of a region, to drag. */
function Corners({ region }: { region: Region }) {
    const { map } = useOL();
    const { edits } = useEditor();
    const latest = React.useRef({ region, edits });
    latest.current = { region, edits };
    const feature = React.useMemo(() => {
        const outline = new Feature(new MultiPolygon(toPolygons(region.parts)));
        outline.setStyle(EDITED_STYLE);
        return outline;
    }, [region]);

    React.useEffect(() => {
        const modify = new Modify({ features: new Collection([feature]), style: GRAB_STYLE });
        modify.on("modifyend", () => {
            const { region, edits } = latest.current;
            const parts = fromPolygons((feature.getGeometry() as MultiPolygon).getCoordinates());
            if (parts.length < region.parts.length || sameParts(parts, region.parts)) {
                feature.setGeometry(new MultiPolygon(toPolygons(region.parts)));
                return;
            }
            void edits.saveRegion({ ...region, parts }, `Reshape ${region.name}`);
        });
        map.addInteraction(modify);
        return () => {
            map.removeInteraction(modify);
        };
    }, [map, feature]);

    return (
        <RLayerVector zIndex={MAP_LAYER_Z.players}>
            <RFeature key={region.id} feature={feature} />
        </RLayerVector>
    );
}

/** Draws an outline corner by corner. */
function DrawOutline({ onDrawn }: { onDrawn: (outline: Corner[]) => void }) {
    const { map } = useOL();
    const latest = React.useRef(onDrawn);
    latest.current = onDrawn;

    React.useEffect(() => {
        const draw = new Draw({ type: "Polygon", style: DRAWING_STYLE, stopClick: true });
        let hasCorners = false;
        draw.on("drawstart", () => {
            hasCorners = true;
        });
        draw.on("drawabort", () => {
            hasCorners = false;
        });
        draw.on("drawend", ({ feature }) => {
            hasCorners = false;
            const outline = cornersOf((feature.getGeometry() as Polygon).getCoordinates()[0]);
            if (outline.length >= 3) latest.current(outline);
        });

        // Finishing with a double click shouldn't zoom in as well
        const zooms = map.getInteractions().getArray().filter((interaction) => interaction instanceof DoubleClickZoom);
        for (const zoom of zooms) zoom.setActive(false);

        // Before the editor's own shortcuts: here they take back the last corner, or the whole outline
        const handleKey = (event: KeyboardEvent) => {
            if (!hasCorners) return;
            const isUndo = (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key?.toLowerCase() === "z";
            if (event.key === "Escape") draw.abortDrawing();
            else if (event.key === "Backspace" || isUndo) draw.removeLastPoint();
            else return;
            event.preventDefault();
        };
        window.addEventListener("keydown", handleKey, true);
        map.addInteraction(draw);
        return () => {
            window.removeEventListener("keydown", handleKey, true);
            for (const zoom of zooms) zoom.setActive(true);
            map.removeInteraction(draw);
        };
    }, [map]);

    return null;
}

/** Draws a hole in the region, or another part of it. */
function DrawPiece({ region, isHole }: { region: Region; isHole: boolean }) {
    const { edits, setRegionTool } = useEditor();
    return (
        <DrawOutline
            onDrawn={(outline) => {
                const parts = isHole ? cutHole(region.parts, outline) : addPart(region.parts, outline);
                if (!parts) {
                    toast.error(isHole ? "That hole doesn't fit" : "That part doesn't fit", {
                        description: isHole ? `Draw it inside ${region.name}, away from other holes.` : `Draw it apart from the rest of ${region.name}.`,
                    });
                    return;
                }
                void edits.saveRegion({ ...region, parts }, isHole ? `Cut a hole in ${region.name}` : `Add a part to ${region.name}`);
                setRegionTool("corners");
            }}
        />
    );
}

/** The region's name to drag, and good spots for it to click. */
function NamePlacer({ region }: { region: Region }) {
    const { map } = useOL();
    const { regions } = useBaseMap();
    const { edits } = useEditor();
    const shape = regions.find((other) => other.region.id === region.id);
    const [x, z] = shape ? [shape.name.x, shape.name.z] : [0, 0];

    const place = (spot: Corner) => void edits.saveRegion({ ...region, name_spot: spot }, `Place the name of ${region.name}`);
    const latest = React.useRef(place);
    latest.current = place;
    const handle = React.useMemo(() => {
        const feature = new Feature(new Point([x, z]));
        feature.setStyle(nameHandleStyle(region.name));
        return feature;
    }, [region.name, x, z]);

    React.useEffect(() => {
        const translate = new Translate({ features: new Collection([handle]), hitTolerance: 4 });
        translate.on("translateend", () => {
            const [toX, toZ] = (handle.getGeometry() as Point).getCoordinates();
            latest.current([Math.round(toX), Math.round(toZ)]);
        });
        map.addInteraction(translate);
        return () => {
            map.removeInteraction(translate);
        };
    }, [map, handle]);

    // Its name can be anywhere in a large region
    const start = React.useRef([x, z]);
    React.useEffect(() => {
        const view = map.getView();
        if (containsCoordinate(view.calculateExtent(map.getSize()), start.current)) return;
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        view.animate({ center: start.current, duration: isCalm ? 0 : 400 });
    }, [map]);

    const suggestions = (shape?.nameRooms ?? []).filter((room) => Math.hypot(room.x - x, room.z - z) > 2);
    return (
        <>
            <RLayerVector zIndex={MAP_LAYER_Z.players}>
                <RFeature key={`${x}:${z}`} feature={handle} />
            </RLayerVector>
            <RLayerVector zIndex={MAP_LAYER_Z.outlines}>
                {suggestions.map((room) => (
                    <RFeature key={`${room.x}:${room.z}`} geometry={new Point([room.x, room.z])} style={NOTHING}>
                        <ROverlay positioning="center-center">
                            <button
                                type="button"
                                aria-label={`Put the name at ${Math.round(room.x)}, ${Math.round(room.z)}`}
                                onClick={() => place([Math.round(room.x), Math.round(room.z)])}
                                className="cursor-pointer rounded-lg border-2 border-dashed border-white/70 bg-black/40 px-2.5 py-1 font-minecraft-seven text-xs whitespace-nowrap text-white/80 outline-none hover:bg-black/70 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
                            >
                                {region.name}
                            </button>
                        </ROverlay>
                    </RFeature>
                ))}
            </RLayerVector>
        </>
    );
}

/** What the picked tool does to the region being edited. */
export function RegionTool() {
    const { seenLayerId } = useBaseMap();
    const { regionId, regionTool, dialog } = useEditor();
    const regions = useMapRegions();
    const others = React.useMemo(() => regions.filter(({ id }) => id !== regionId), [regions, regionId]);
    const edited = regions.find(({ id }) => id === regionId);

    if (seenLayerId !== REGION_LAYER || dialog) return null;
    const isDrawing = regionTool === "hole" || regionTool === "part";
    return (
        <>
            {edited && (regionTool === "corners" || regionTool === "erase" || isDrawing) && <EditedOutline region={edited} canDrag={regionTool === "corners"} />}
            {edited && isDrawing && <DrawPiece region={edited} isHole={regionTool === "hole"} />}
            {edited && regionTool === "name" && edited.name_size > 0 && <NamePlacer key={edited.id} region={edited} />}
            <Outlines regions={isDrawing ? regions : others} />
        </>
    );
}

function EditedOutline({ region, canDrag }: { region: Region; canDrag: boolean }) {
    const outline = React.useMemo(() => new MultiPolygon(toPolygons(region.parts)), [region.parts]);
    if (canDrag) return <Corners region={region} />;
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.outlines}>
            <RFeature geometry={outline} style={EDITED_STYLE} />
        </RLayerVector>
    );
}

/** Draws a new region. */
export function RegionDrawTool() {
    const { seenLayerId } = useBaseMap();
    const { dialog, openDialog } = useEditor();
    const regions = useMapRegions();

    if (seenLayerId !== REGION_LAYER || dialog) return null;
    return (
        <>
            <DrawOutline
                onDrawn={(outline) => {
                    const parts = [{ outline, holes: [] }];
                    const isInner = regions.some((other) => liesIn(parts, other.parts));
                    const region: Region = {
                        ...NEW_REGION,
                        id: `region-${Date.now()}`,
                        name: "",
                        color: nextRegionColour(regions.length),
                        parts,
                        // A town in a kingdom shouldn't split up the kingdom's pins
                        pins: isInner ? "around" : NEW_REGION.pins,
                    };
                    openDialog({ type: "region", region });
                }}
            />
            <Outlines regions={regions} />
        </>
    );
}
