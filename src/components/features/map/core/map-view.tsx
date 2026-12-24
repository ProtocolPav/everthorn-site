import React from "react";
import { useOL } from "rlayers";
import type MapBrowserEvent from "ol/MapBrowserEvent";
import View from "ol/View";
import type { Coordinate } from "ol/coordinate";
import type { Extent } from "ol/extent";

import { MAP_ZOOM, VIEW_RESOLUTIONS, minecraftViewProjection } from "@/components/features/map/lib/projections.ts";
import { keepInside } from "@/components/features/map/lib/world-border.ts";

interface MapViewSetupProps {
    /** Minecraft `[x, z]` to open on. */
    center: Coordinate;
    /** OL zoom to open on. */
    zoom: number;
    /** Minecraft `[minX, minZ, maxX, maxZ]` to fit instead of `center`/`zoom` (Leaflet `bounds`). */
    fit?: Extent;
    /** Blocks from spawn to the world border. The map can't be moved past it. Undefined while it isn't known. */
    border?: number;
}

const MOVE_BACK_MS = 400;

/**
 * Installs the shared world-map view: Geode zoom levels, no rotation, and kept inside the world border.
 * rlayers' `<RMap>` can't pass `resolutions` or `constrainOnlyCenter`, so the view it creates is
 * swapped out in a layout effect, before any other effect reads it. Applied once, on mount.
 */
function MapViewSetup({ center, zoom, fit, border }: MapViewSetupProps) {
    const { map } = useOL();
    const latestBorder = React.useRef(border);

    React.useLayoutEffect(() => {
        const view = new View({
            projection: minecraftViewProjection,
            center,
            zoom,
            resolutions: VIEW_RESOLUTIONS,
            minZoom: MAP_ZOOM.min,
            maxZoom: MAP_ZOOM.max,
            // Leaflet maps don't rotate
            enableRotation: false,
        });
        // OpenLayers only knows square limits that never change. Worlds are round, and each has its own size
        view.getConstraints().center = (at, resolution, _size, isMoving) =>
            at && latestBorder.current !== undefined ? keepInside(at, latestBorder.current, resolution, !!isMoving) : at;
        map.setView(view);

        if (!fit) return;
        // Fitting needs the map's size; in a dialog that may only be known after it lays out
        const fitView = () => {
            const size = map.getSize();
            if (!size || size[0] === 0 || size[1] === 0) return false;
            view.fit(fit, { size });
            return true;
        };
        if (fitView()) return;
        const onResize = () => {
            if (fitView()) map.un("change:size", onResize);
        };
        map.on("change:size", onResize);
        return () => map.un("change:size", onResize);
        // Only on mount, like Leaflet's MapContainer `center`/`zoom`/`bounds`
    }, [map]);

    React.useLayoutEffect(() => {
        latestBorder.current = border;
        const view = map.getView();
        // When the new border is closer. A map that's still moving stops there by itself
        if (border !== undefined && !view.getAnimating() && !view.getInteracting()) view.resolveConstraints(MOVE_BACK_MS);
    }, [map, border]);

    // Arrow keys move the map, but a slider on top of it needs them itself
    React.useEffect(() => {
        // Returning false keeps the key from the map
        const isForMap = (event: unknown) => {
            const { target } = (event as MapBrowserEvent<KeyboardEvent>).originalEvent;
            return !(target instanceof Element && target.closest("[role=slider]"));
        };
        map.addEventListener("keydown", isForMap);
        return () => map.removeEventListener("keydown", isForMap);
    }, [map]);

    return null;
}

export { MapViewSetup };
