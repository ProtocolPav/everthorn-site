import React, { useState, type ReactNode } from "react";
import { RFeature, RLayerVector, RMap, useOL } from "rlayers";
import type { MapBrowserEvent } from "ol";
import { Circle, LineString, Point } from "ol/geom";
import DoubleClickZoom from "ol/interaction/DoubleClickZoom";
import type { Coordinate } from "ol/coordinate";
import type { Extent } from "ol/extent";

import { WorldTileLayer } from "@/components/features/map/layers/tile-layer.tsx";
import { useWorldBorder } from "@/components/features/map/hooks/use-world-border.ts";
import { MapViewSetup } from "@/components/features/map/core/map-view.tsx";
import { fromLegacyZoom, minecraftViewProjection } from "@/components/features/map/lib/projections.ts";
import {
    PICKER_PALETTES,
    PICKER_RADIUS_LINE_STYLE,
    PICKER_REFERENCE_AREA_STYLE,
    createPickerBlockStyle,
    createPickerCircleStyle,
    createPickerRadiusLabelStyle,
    createPickerReferencePointStyle,
    ensureMapFonts,
} from "@/components/features/map/lib/styles.tsx";
import type { MapReference } from "@/components/features/map/picker/map-references.tsx";

export type PickerMode = "point" | "circle";

/** A block on the map, with a horizontal radius (0 when only a point is picked). */
export interface MapArea {
    x: number;
    z: number;
    radius: number;
}

export interface MapPoint {
    x: number;
    z: number;
}

const CENTRE_STYLE = createPickerBlockStyle(PICKER_PALETTES.diamond, 14);
const ANCHOR_STYLE = createPickerBlockStyle(PICKER_PALETTES.gold, 12);
const AREA_STYLE = createPickerCircleStyle(PICKER_PALETTES.diamond, false);
const DRAWING_STYLE = createPickerCircleStyle(PICKER_PALETTES.gold, true);

/** Leaflet `zoom: -1` when there's nothing picked yet. */
const EMPTY_ZOOM = fromLegacyZoom(-1);

// Map coordinates are Minecraft [x, z]; one unit is one block
function toPoint([x, z]: Coordinate): MapPoint {
    return { x, z };
}

function toBlock(point: MapPoint): MapPoint {
    return { x: Math.floor(point.x), z: Math.floor(point.z) };
}

/** The middle of a block, where markers and circles are drawn. */
function blockCentre(point: MapPoint): Coordinate {
    return [point.x + 0.5, point.z + 0.5];
}

function distance(a: MapPoint, b: MapPoint): number {
    return Math.hypot(a.x - b.x, a.z - b.z);
}

interface SelectionToolProps {
    mode: PickerMode;
    value: MapArea | null;
    onChange: (value: MapArea | null) => void;
    onHover: (point: MapPoint | null) => void;
    onDrawingRadius: (radius: number | null) => void;
}

function SelectionTool({ mode, value, onChange, onHover, onDrawingRadius }: SelectionToolProps) {
    const { map } = useOL();
    const [anchor, setAnchor] = useState<MapPoint | null>(null);
    const [hover, setHover] = useState<MapPoint | null>(null);

    // Map listeners read the latest props/state without re-subscribing
    const latest = React.useRef({ mode, anchor, onChange, onHover });
    latest.current = { mode, anchor, onChange, onHover };

    React.useEffect(() => {
        // Double clicks place blocks, so they shouldn't zoom (Leaflet `doubleClickZoom={false}`)
        const doubleClick = map
            .getInteractions()
            .getArray()
            .filter((interaction) => interaction instanceof DoubleClickZoom);
        doubleClick.forEach((interaction) => interaction.setActive(false));

        const handleClick = (event: MapBrowserEvent) => {
            const { mode, anchor, onChange } = latest.current;
            const block = toBlock(toPoint(event.coordinate));
            if (mode === "point") {
                onChange({ ...block, radius: 0 });
                return;
            }
            if (!anchor) {
                setAnchor(block);
                onChange(null);
                return;
            }
            onChange({ ...anchor, radius: Math.max(1, Math.round(distance(anchor, block))) });
            setAnchor(null);
        };

        const handleMove = (event: MapBrowserEvent) => {
            const point = toPoint(event.coordinate);
            setHover(point);
            latest.current.onHover(point);
        };

        // Right-click starts over
        const handleContextMenu = (event: MouseEvent) => {
            event.preventDefault();
            setAnchor(null);
        };

        const handleLeave = () => latest.current.onHover(null);

        const viewport = map.getViewport();
        map.on("click", handleClick);
        map.on("pointermove", handleMove);
        viewport?.addEventListener("contextmenu", handleContextMenu);
        viewport?.addEventListener("pointerleave", handleLeave);

        return () => {
            doubleClick.forEach((interaction) => interaction.setActive(true));
            map.un("click", handleClick);
            map.un("pointermove", handleMove);
            viewport?.removeEventListener("contextmenu", handleContextMenu);
            viewport?.removeEventListener("pointerleave", handleLeave);
        };
    }, [map]);

    const drawingRadius = anchor && hover ? Math.max(1, distance(anchor, toBlock(hover))) : 0;
    // What a click here would save: the same rounding as handleClick
    const shownRadius = anchor && hover ? Math.max(1, Math.round(distance(anchor, toBlock(hover)))) : null;

    React.useEffect(() => {
        onDrawingRadius(shownRadius);
    }, [shownRadius, onDrawingRadius]);

    return (
        <RLayerVector zIndex={10}>
            {anchor && (
                <>
                    {hover && (
                        <>
                            <RFeature geometry={new Circle(blockCentre(anchor), drawingRadius)} style={DRAWING_STYLE} />
                            <RFeature
                                geometry={new LineString([blockCentre(anchor), blockCentre(toBlock(hover))])}
                                style={PICKER_RADIUS_LINE_STYLE}
                            />
                            <RFeature
                                geometry={new Point(blockCentre(toBlock(hover)))}
                                style={createPickerRadiusLabelStyle(shownRadius ?? 1)}
                            />
                        </>
                    )}
                    <RFeature geometry={new Point(blockCentre(anchor))} style={ANCHOR_STYLE} />
                </>
            )}
            {value && !anchor && (
                <>
                    {value.radius > 0 && (
                        <RFeature geometry={new Circle(blockCentre(value), value.radius)} style={AREA_STYLE} />
                    )}
                    <RFeature geometry={new Point(blockCentre(value))} style={CENTRE_STYLE} />
                </>
            )}
        </RLayerVector>
    );
}

/** Faded markers for points and areas placed elsewhere in the form. */
function ReferenceLayer({ references }: { references: MapReference[] }) {
    const [, setFontsLoaded] = useState(false);

    // Labels are drawn on a canvas, so redraw them once the Minecraft font is ready
    React.useEffect(() => {
        let cancelled = false;
        void ensureMapFonts().then(() => !cancelled && setFontsLoaded(true));
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <RLayerVector zIndex={5}>
            {references.map((reference, index) => (
                <React.Fragment key={index}>
                    {reference.radius > 0 && (
                        <RFeature geometry={new Circle(blockCentre(reference), reference.radius)} style={PICKER_REFERENCE_AREA_STYLE} />
                    )}
                    <RFeature geometry={new Point(blockCentre(reference))} style={createPickerReferencePointStyle(reference.label)} />
                </React.Fragment>
            ))}
        </RLayerVector>
    );
}

interface LocationPickerMapProps {
    mode: PickerMode;
    layer: string;
    value: MapArea | null;
    onChange: (value: MapArea | null) => void;
    /** Points and areas placed elsewhere, drawn faded so new ones can be placed relative to them. */
    references?: MapReference[];
    /**
     * Rendered above the map, e.g. the dialog's floating controls. Gets the block under the cursor
     * and, while an area is being drawn, the radius a click would set.
     */
    children?: (hover: MapPoint | null, drawingRadius: number | null) => ReactNode;
}

function LocationPickerMap({ mode, layer, value, onChange, references = [], children }: LocationPickerMapProps) {
    const border = useWorldBorder(layer);
    const [hover, setHover] = useState<MapPoint | null>(null);
    const [drawingRadius, setDrawingRadius] = useState<number | null>(null);

    // Open centred on the current area, or on spawn when there is none yet
    const [initialFit] = useState<Extent | undefined>(() => {
        if (!value) return undefined;
        const r = Math.max(value.radius, 24) * 2;
        return [value.x - r, value.z - r, value.x + r, value.z + r];
    });

    return (
        <div data-slot="location-picker-map" className="relative h-full w-full">
            <RMap
                initial={{ center: [0, 0], zoom: EMPTY_ZOOM }}
                projection={minecraftViewProjection}
                noDefaultControls={true}
                className="relative z-0 h-full w-full cursor-crosshair bg-gray-950"
            >
                <MapViewSetup center={[0, 0]} zoom={EMPTY_ZOOM} fit={initialFit} border={border} />
                <WorldTileLayer layer={layer} />
                {references.length > 0 && <ReferenceLayer references={references} />}
                <SelectionTool
                    mode={mode}
                    value={value}
                    onChange={onChange}
                    onHover={setHover}
                    onDrawingRadius={setDrawingRadius}
                />
            </RMap>
            {children?.(hover && toBlock(hover), drawingRadius)}
        </div>
    );
}

export { LocationPickerMap };
