import { clusterRadius } from "@/components/features/map/lib/cluster-radius.ts";
import { MAP_ZOOM, VIEW_RESOLUTIONS, fromLegacyZoom } from "@/components/features/map/lib/projections.ts";

interface Point {
    x: number;
    z: number;
}

/** Close enough to recognise a build, far enough to see what's around it. */
const CLOSEST_START = fromLegacyZoom(1);
/** Someone looking at single blocks doesn't want to arrive like that. */
const FURTHEST_START = fromLegacyZoom(3);

/** The zoom to arrive at a pin with: near the current one, but close enough that the pin isn't in a group. */
export function arrivalZoom({ x, z }: Point, neighbours: Point[], currentZoom: number): number {
    const start = Math.min(FURTHEST_START, Math.max(CLOSEST_START, currentZoom));
    // Pins group within a square, so the larger of the two distances counts
    const closest = Math.min(...neighbours.map((other) => Math.max(Math.abs(other.x - x), Math.abs(other.z - z))));
    const standsAlone = (zoom: number) => closest > clusterRadius(zoom) * VIEW_RESOLUTIONS[zoom];
    if (standsAlone(Math.floor(start))) return start;
    for (let zoom = Math.floor(start) + 1; zoom <= MAP_ZOOM.max; zoom++) if (standsAlone(zoom)) return zoom;
    // It never does, so there's no point in going closer
    return start;
}

/** The zoom at the top of a long flight, where both ends are on the screen, or `null` for a short one. */
export function flightZoom(distance: number, screen: number, from: number, to: number): number | null {
    const lowest = Math.min(from, to);
    const zoom = fromLegacyZoom(Math.log2(screen / Math.max(1, distance)));
    return zoom < lowest - 0.5 ? Math.max(MAP_ZOOM.min, zoom) : null;
}
