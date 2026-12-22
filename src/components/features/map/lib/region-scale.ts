import { ease } from "@/components/features/map/lib/noise.ts";

/** From how large a region is on the screen, in px, its look starts to grow, and where it's as large as it was set to be. */
const GROWS = [40, 220];
/** How much is left of its lines, bands and patterns when it's small. */
const SMALLEST = 0.6;
/** A region inside another appears between these sizes, in px. So a town waits until you're much closer than a county. */
const APPEARS = [110, 170];
/** How much stronger a small region is filled. From afar you tell regions apart by their colour, not by their lines. */
const FULLEST = 2.2;

const between = ([from, to]: number[], value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

export interface RegionScale {
    /** What the widths of its look are multiplied by. */
    size: number;
    /** How visible the whole region is. */
    opacity: number;
    /** What the strength of its fill is multiplied by. */
    fill: number;
    /** From 0 for a small region to 1 for one that's drawn as it was set to be. */
    growth: number;
}

/** How visible a region is. One that waits is only there once it's large enough on the screen. */
export function visibilityOf({ size, waits }: { size: number; waits: boolean }, resolution: number): number {
    return waits ? ease(between(APPEARS, Math.sqrt(size) / resolution)) : 1;
}

/** Its pins and its name only count as its own from here. */
export function isRegionShown(region: { size: number; waits: boolean }, resolution: number): boolean {
    return visibilityOf(region, resolution) >= 0.5;
}

/**
 * How heavy a region's look is. Lines of the same width everywhere would take over a small region, so its look shrinks
 * along with it. `resolution` is how many blocks go in a px.
 */
export function scaleRegion(region: { size: number; waits: boolean }, resolution: number): RegionScale {
    const growth = between(GROWS, Math.sqrt(region.size) / resolution);
    return {
        size: SMALLEST + (1 - SMALLEST) * growth,
        opacity: visibilityOf(region, resolution),
        fill: FULLEST + (1 - FULLEST) * growth,
        growth,
    };
}
