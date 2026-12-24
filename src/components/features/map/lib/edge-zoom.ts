import { MAP_ZOOM } from "./projections.ts";

/** Finger travel per zoom level, and how far apart the rail's notches are. */
export const PX_PER_ZOOM_LEVEL = 40;
/** Finger travel before a touch on the edge counts as a drag. */
const DRAG_SLOP_PX = 7;
/** How much more up or down than sideways a drag must go to zoom. A pan often starts a little slanted. */
const ZOOM_STEEPNESS = 1.5;
/** How strongly the map lingers on whole zoom levels, where its pixels are crisp. 1 = not at all. */
const NOTCH_PULL = 1.5;
/** How close to a notch counts as reaching it, in zoom levels. */
const NOTCH_REACH = 0.15;
/** The furthest a drag stretches past the map's range, in zoom levels. */
const MAX_STRETCH = 0.6;

/** Every zoom level that has a notch on the rail. */
export const ZOOM_NOTCHES = Array.from({ length: MAP_ZOOM.max - MAP_ZOOM.min + 1 }, (_, i) => MAP_ZOOM.min + i);

export type TouchIntent = "undecided" | "zoom" | "pan";

/** What a finger that landed on the edge is doing: only a drag up or down is meant to zoom. */
export function touchIntent(dx: number, dy: number): TouchIntent {
    if (Math.hypot(dx, dy) < DRAG_SLOP_PX) return "undecided";
    return Math.abs(dy) > Math.abs(dx) * ZOOM_STEEPNESS ? "zoom" : "pan";
}

/** Where a drag has zoomed to: in when it goes up, out when it goes down. Goes on past the map's range. */
export function dragZoom(startZoom: number, dy: number): number {
    return startZoom - dy / PX_PER_ZOOM_LEVEL;
}

export function clampZoom(zoom: number): number {
    return Math.min(MAP_ZOOM.max, Math.max(MAP_ZOOM.min, zoom));
}

/** Pulls a zoom towards its nearest notch, so the map seems to click into each level. */
export function pullToNotch(zoom: number): number {
    const notch = Math.round(zoom);
    const off = zoom - notch;
    return notch + Math.sign(off) * 0.5 * (2 * Math.abs(off)) ** NOTCH_PULL;
}

/** Past the map's range, the zoom follows the finger less and less, like a rubber band. */
export function stretchPastEnds(zoom: number): number {
    const end = clampZoom(zoom);
    const past = Math.abs(zoom - end);
    return end + Math.sign(zoom - end) * MAX_STRETCH * (past / (past + 2));
}

/** The notch a drag is on now. Stays on `last` until the next one is reached, so a shaky finger doesn't tick twice. */
export function reachedNotch(zoom: number, last: number): number {
    if (zoom >= last + 1 - NOTCH_REACH) return Math.floor(zoom + NOTCH_REACH);
    if (zoom <= last - 1 + NOTCH_REACH) return Math.ceil(zoom - NOTCH_REACH);
    return last;
}

export type ZoomTierId = "phantom" | "elytra" | "parrot" | "bee" | "silverfish";

export interface ZoomTier {
    id: ZoomTierId;
    label: string;
    /** Highest rounded OL zoom that still shows this tier. */
    maxZoom: number;
}

/** From the sky down to the ground: what's flying (or crawling) at this height. */
const ZOOM_TIERS: readonly ZoomTier[] = [
    { id: "phantom", label: "Phantom", maxZoom: 3 },
    { id: "elytra", label: "Elytra", maxZoom: 5 },
    { id: "parrot", label: "Parrot", maxZoom: 7 },
    { id: "bee", label: "Bee", maxZoom: 9 },
    { id: "silverfish", label: "Silverfish", maxZoom: MAP_ZOOM.max },
];

export function zoomTier(zoom: number): ZoomTier {
    const level = Math.round(zoom);
    return ZOOM_TIERS.find((tier) => level <= tier.maxZoom) ?? ZOOM_TIERS[ZOOM_TIERS.length - 1];
}
