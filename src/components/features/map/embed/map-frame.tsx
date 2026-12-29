import React from "react";
import { useOL } from "rlayers";

import { BaseMap } from "@/components/features/map/base-map.tsx";
import type { MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { EmbeddedMap, OpenMapButton, ZoomButtons } from "@/components/features/map/embed/embedded-map.tsx";
import { NamedSpot } from "@/components/features/map/embed/named-spot.tsx";
import { zoomForWidth, zoomFromWidth, type MapFrameView } from "@/components/features/map/lib/frame-view.ts";
import { fromLegacyZoom, toLegacyZoom } from "@/components/features/map/lib/projections.ts";
import { mapLink } from "@/lib/map-link.ts";

/** Zooms along with the width, so the same land is in view on every screen. */
function SameLand({ zoom }: { zoom: number }) {
    const { map } = useOL();
    const wanted = React.useRef(zoom);
    wanted.current = zoom;
    React.useLayoutEffect(() => {
        const fit = () => {
            const width = map.getSize()?.[0];
            if (width) map.getView().setZoom(fromLegacyZoom(zoomForWidth(wanted.current, width)));
        };
        fit();
        map.on("change:size", fit);
        return () => map.un("change:size", fit);
    }, [map]);
    return null;
}

/** The map as someone set it up for a page. Readers can't move it, only open the full map. */
export function MapFrame({ view }: { view: MapFrameView }) {
    const { x, z, layer, zoom, marker } = view;
    const extensions = React.useMemo<MapExtension[]>(
        () => [
            {
                id: "frame",
                corner: <OpenMapButton href={mapLink([x, 0, z], null, { layer, zoom: Math.round(zoom) })} />,
                children: (
                    <>
                        <SameLand zoom={zoom} />
                        {marker && <NamedSpot x={x} z={z} name={marker} />}
                    </>
                ),
            },
        ],
        [x, z, layer, zoom, marker],
    );
    // It only opens once, so another view is another map
    return <EmbeddedMap key={`${x},${z},${layer},${zoom}`} start={{ x, z, layer, zoom }} shows={view.pins} extensions={extensions} hidesPending still />;
}

interface MovableMapFrameProps {
    view: MapFrameView;
    onMove: (to: Pick<MapFrameView, "x" | "z" | "zoom">) => void;
}

const MovableContext = React.createContext<MovableMapFrameProps | null>(null);

function useMovable(): MovableMapFrameProps {
    const context = React.useContext(MovableContext);
    if (!context) throw new Error("useMovable must be used inside <MovableMapFrame>");
    return context;
}

/** Keeps the map and the view the same, whichever of them changes. */
function MovingView() {
    const { map } = useOL();
    const { showLayer } = useBaseMap();
    const { view, onMove } = useMovable();
    const { x, z, layer, zoom, marker } = view;

    React.useEffect(() => {
        const report = () => {
            const width = map.getSize()?.[0];
            const [toX, toZ] = map.getView().getCenter() ?? [];
            const toZoom = map.getView().getZoom();
            if (!width || toX === undefined || toZoom === undefined) return;
            onMove({ x: Math.round(toX), z: Math.round(toZ), zoom: zoomFromWidth(toLegacyZoom(toZoom), width) });
        };
        map.on("moveend", report);
        return () => map.un("moveend", report);
    }, [map, onMove]);

    React.useEffect(() => {
        const [fromX, fromZ] = map.getView().getCenter() ?? [];
        if (Math.round(fromX) === x && Math.round(fromZ) === z) return;
        // Without sliding there: another number may be typed before it arrives
        map.getView().cancelAnimations();
        map.getView().setCenter([x, z]);
    }, [map, x, z]);

    const shown = React.useRef(layer);
    React.useEffect(() => {
        if (shown.current === layer) return;
        shown.current = layer;
        showLayer(layer);
    }, [layer, showLayer]);

    return (
        <>
            <SameLand zoom={zoom} />
            {marker && <NamedSpot x={x} z={z} name={marker} />}
        </>
    );
}

// The same list all the time, because pins redraw along with it
const MOVABLE: MapExtension[] = [
    {
        id: "frame",
        corner: <ZoomButtons />,
        children: <MovingView />,
        // A click is not for the pins here
        onClick: () => true,
        cursor: () => "grab",
    },
];

/** The same map, to drag and zoom until it shows the right place. Keep `onMove` the same function. */
export function MovableMapFrame({ view, onMove }: MovableMapFrameProps) {
    const [start] = React.useState(view);
    return (
        <MovableContext value={{ view, onMove }}>
            <div className="relative isolate size-full overflow-hidden rounded-xl [&_.ol-viewport]:isolate">
                <BaseMap start={start} controls={false} shows={view.pins} extensions={MOVABLE} hidesPending />
                {/* The middle, which is what the coordinates are about */}
                {!view.marker && (
                    <div
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 left-1/2 z-5 size-5 -translate-1/2 opacity-80 drop-shadow-[0_0_2px_black] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-white after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-white"
                    />
                )}
            </div>
        </MovableContext>
    );
}
