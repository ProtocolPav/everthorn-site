import React from "react";
import { useOL } from "rlayers";
import { Point } from "ol/geom";

import { glideTo, isVisibleStep } from "@/components/features/map/lib/glide.ts";

interface GlidingPointOptions {
    x: number;
    z: number;
    /** Another layer has other coordinates, so there the point jumps. */
    layer: string;
    /** Further than this, in blocks, isn't walking or flying but teleporting: it jumps. */
    furthest: number;
}

/** A point on the map that moves steadily from one position to the next. */
export function useGlidingPoint({ x, z, layer, furthest }: GlidingPointOptions): Point {
    const { map } = useOL();
    const [point] = React.useState(() => new Point([x, z]));
    const lastLayer = React.useRef(layer);

    React.useLayoutEffect(() => {
        const from = point.getCoordinates();
        const to = [x, z];
        const switched = lastLayer.current !== layer;
        lastLayer.current = layer;
        if (from[0] === x && from[1] === z) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (switched || reducedMotion || Math.hypot(x - from[0], z - from[1]) > furthest) {
            point.setCoordinates(to);
            return;
        }

        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const { at, arrived } = glideTo(from, to, now - start);
            if (arrived || isVisibleStep(point.getCoordinates(), at, map.getView().getResolution() ?? 1)) {
                point.setCoordinates(at);
            }
            if (!arrived) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [map, point, x, z, layer, furthest]);

    return point;
}
