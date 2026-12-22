import { clusterRadius, fewestInGroup, sameSpotReach } from "@/components/features/map/lib/cluster-radius.ts";
import { MAP_ZOOM, VIEW_RESOLUTIONS, fromLegacyZoom } from "@/components/features/map/lib/projections.ts";

interface Point {
    x: number;
    z: number;
}

/** How long the camera takes to somewhere close by. */
export const SHORT_FLIGHT_MS = 700;

/** Close enough to recognise a build, far enough to see what's around it. */
const CLOSEST_START = fromLegacyZoom(1);
/** Someone looking at single blocks doesn't want to arrive like that. */
const FURTHEST_START = fromLegacyZoom(3);

/** The zoom to arrive at a pin with: near the current one, but close enough that the pin isn't in a group. */
export function arrivalZoom({ x, z }: Point, neighbours: Point[], currentZoom: number): number {
    const start = Math.min(FURTHEST_START, Math.max(CLOSEST_START, currentZoom));
    // Pins group within a square, so the larger of the two distances counts
    const distances = neighbours.map((other) => Math.max(Math.abs(other.x - x), Math.abs(other.z - z)));
    const closest = Math.min(...distances);
    const standsAlone = (zoom: number) => {
        const radius = clusterRadius(zoom) * VIEW_RESOLUTIONS[zoom];
        if (closest > radius) return true;
        // Its group could form around a pin next to it, and reach as far again on the other side
        const largestGroup = 1 + distances.filter((distance) => distance <= radius * 2).length;
        return closest > (sameSpotReach(zoom) ?? -1) && largestGroup < fewestInGroup(zoom);
    };
    if (standsAlone(Math.floor(start))) return start;
    for (let zoom = Math.floor(start) + 1; zoom <= MAP_ZOOM.max; zoom++) if (standsAlone(zoom)) return zoom;
    // It never does, so there's no point in going closer
    return start;
}

/** The first closer zoom where a group of pins comes apart, or `null` when they're all in the same spot. */
export function openingZoom(pins: Point[], currentZoom: number): number | null {
    // Any of them can end up as the middle of the group, and the others join it within its radius
    const reaches = pins.map((middle) => Math.max(...pins.map(({ x, z }) => Math.max(Math.abs(x - middle.x), Math.abs(z - middle.z)))));
    const reach = Math.min(...reaches);
    for (let zoom = Math.floor(currentZoom) + 1; zoom <= MAP_ZOOM.max; zoom++) {
        if (reach > (pins.length < fewestInGroup(zoom) ? (sameSpotReach(zoom) ?? -1) : clusterRadius(zoom) * VIEW_RESOLUTIONS[zoom])) return zoom;
    }
    return null;
}

/** The closest zoom where an area fits on the screen, with some land around it. */
export function fittingZoom(radius: number, screen: number): number {
    return Math.max(MAP_ZOOM.min, fromLegacyZoom(Math.log2(screen / (radius * 2.8))));
}

/** The zoom at the top of a long flight, where both ends are on the screen, or `null` for a short one. */
export function flightZoom(distance: number, screen: number, from: number, to: number): number | null {
    const lowest = Math.min(from, to);
    const zoom = fromLegacyZoom(Math.log2(screen / Math.max(1, distance)));
    return zoom < lowest - 0.5 ? Math.max(MAP_ZOOM.min, zoom) : null;
}
