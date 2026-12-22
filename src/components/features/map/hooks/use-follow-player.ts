import React from "react";
import { useOL } from "rlayers";
import type { MapBrowserEvent } from "ol";
import type Point from "ol/geom/Point";

import { freezeGround } from "@/components/features/map/core/frozen-ground.ts";
import { followStep } from "@/components/features/map/lib/follow-camera.ts";
import { dimensionLayer, isDimension, layerDimension } from "@/lib/dimensions.ts";

interface FollowPlayerOptions {
    following: boolean;
    /** The player's place on the map, which moves with them. */
    point: Point;
    dimension: string;
    /** The layer that can be seen. */
    layer: string;
    /** The player is in a dimension that another layer shows. */
    onTravel: (layer: string) => void;
    /** Someone took over the map. */
    onStop: () => void;
}

/** Keeps a player in the middle of the map, also when they go to another dimension, until someone drags the map or picks a layer. */
export function useFollowPlayer({ following, point, dimension, layer, onTravel, onStop }: FollowPlayerOptions): void {
    const { map } = useOL();
    const latest = React.useRef({ layer, onTravel, onStop });
    React.useLayoutEffect(() => {
        latest.current = { layer, onTravel, onStop };
    });
    /** Where the player is on the screen, in pixels from the middle. */
    const offset = React.useRef([0, 0]);
    const travellingTo = React.useRef<string | null>(null);

    React.useEffect(() => {
        if (!following) return;
        // TODO: let the player know in the game, with something like "You feel a presence watching you...".
        // Needs `POST /v1/guilds/me/online/{thorny_id}/watch`, request 16 in docs/api/nexuscore-requests.md.
    }, [following]);

    React.useEffect(() => {
        if (!following || !isDimension(dimension) || layerDimension(latest.current.layer) === dimension) return;
        const center = map.getView().getCenter();
        const resolution = map.getView().getResolution() ?? 1;
        const [x, z] = point.getCoordinates();
        if (center) offset.current = [(x - center[0]) / resolution, (z - center[1]) / resolution];
        travellingTo.current = dimensionLayer(dimension);
        freezeGround(map);
        latest.current.onTravel(travellingTo.current);
    }, [map, following, dimension, point]);

    // Coordinates differ between dimensions. Jump along before the browser draws, so the player stays put on the screen
    const seenLayer = React.useRef(layer);
    React.useLayoutEffect(() => {
        if (seenLayer.current === layer) return;
        seenLayer.current = layer;
        const travelled = travellingTo.current === layer;
        travellingTo.current = null;
        if (!following) return;
        if (!travelled) {
            latest.current.onStop();
            return;
        }
        const view = map.getView();
        const resolution = view.getResolution() ?? 1;
        const [x, z] = point.getCoordinates();
        view.cancelAnimations();
        view.setCenter([x - offset.current[0] * resolution, z - offset.current[1] * resolution]);
        // Names are placed right away, so the map can't wait for the next frame
        map.renderSync();
    }, [map, layer, following, point]);

    React.useEffect(() => {
        if (!following) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let last = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const elapsedMs = Math.max(0, now - last);
            last = now;
            frame = requestAnimationFrame(step);
            const view = map.getView();
            const center = view.getCenter();
            const size = map.getSize();
            // Zooming goes first, the camera catches up after it
            if (!center || !size || view.getAnimating() || view.getInteracting()) return;
            const target = point.getCoordinates();
            const next = followStep({ center, target, resolution: view.getResolution() ?? 1, size, elapsedMs, reducedMotion });
            if (next) view.setCenter(next);
        });

        const handleDrag = (event: MapBrowserEvent) => {
            // Two fingers zoom
            if ((event.activePointers?.length ?? 1) < 2) latest.current.onStop();
        };
        map.on("pointerdrag", handleDrag);
        return () => {
            cancelAnimationFrame(frame);
            map.un("pointerdrag", handleDrag);
        };
    }, [map, following, point]);
}
