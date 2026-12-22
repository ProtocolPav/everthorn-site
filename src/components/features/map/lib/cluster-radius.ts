import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";

/** Zoomed all the way out, wide groups keep the whole-world view calm. */
const WIDEST = 50;
/** Up close, pins only group when their icons would nearly touch. */
const NARROWEST = 20;
const WIDEST_UP_TO = fromLegacyZoom(-4);
const STEP = 12;

/**
 * How close pins must be to group, in px, at a whole OL zoom. It shrinks while zooming in, so a pin
 * leaves its group before there's room for its name: group, then pin, then pin with its name.
 */
export function clusterRadius(zoom: number): number {
    return Math.max(NARROWEST, WIDEST - Math.max(0, zoom - WIDEST_UP_TO) * STEP);
}
