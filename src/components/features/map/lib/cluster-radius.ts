import { LEGACY_ZOOM_OFFSET, fromLegacyZoom } from "@/components/features/map/lib/projections.ts";

/** Zoomed all the way out, wide groups keep the whole-world view calm. */
const WIDEST = 50;
/** Up close, pins only group when their icons would nearly touch. */
const NARROWEST = 20;
const WIDEST_UP_TO = fromLegacyZoom(-4);
const STEP = 8;

/**
 * How close pins must be to group, in px, at a whole OL zoom. It shrinks while zooming in, so a pin
 * leaves its group before there's room for its name: group, then pin, then pin with its name.
 */
export function clusterRadius(zoom: number): number {
    return Math.max(NARROWEST, WIDEST - Math.max(0, zoom - WIDEST_UP_TO) * STEP);
}

/** From here on someone is close enough to go for a single pin. */
const UP_CLOSE = fromLegacyZoom(1);

/**
 * How close pins must be, in blocks, to group however few they are, or `null` for never. They're on the same
 * spot, so up close the ones underneath couldn't be clicked. From afar a number would only be in the way.
 */
export function sameSpotReach(zoom: number): number | null {
    return zoom >= UP_CLOSE ? Math.min(1, 4 * 2 ** (LEGACY_ZOOM_OFFSET - zoom)) : null;
}

/**
 * The fewest pins that make a group at a whole OL zoom. Two pins say more than a number, and the closer
 * someone is, the larger a crowd has to be.
 */
export function fewestInGroup(zoom: number): number {
    if (zoom >= UP_CLOSE) return 6;
    return zoom >= fromLegacyZoom(0) ? 4 : 3;
}

/** Groups closer than this, in px, would overlap, so they become one. */
export const BLOCK_SIZE = 32;
/** Pins this close to the middle of a group, in px, would be hidden behind it, so they join it. */
export const BEHIND_BLOCK = 20;
