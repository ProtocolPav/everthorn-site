import { MAP_REGIONS } from "@/components/features/map/config/preview-places.ts";
import { roomForName, wander } from "@/components/features/map/lib/land-shapes.ts";
import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";
import type { Region } from "@/components/features/map/types";

type Spot = [number, number];

/** The closest whole OL zoom at which all of a region's pins disappear into its name. */
export const GATHERED_UP_TO = fromLegacyZoom(-3);

export interface RegionShape {
    region: Region;
    /** The border as it's drawn. */
    border: Spot[];
    /** Where its name goes, and how wide it can be. */
    name: { x: number; z: number; width: number };
}

const BORDERS = MAP_REGIONS.map((region) => ({ region, border: wander(region.polygon) }));

/** Every region, with its name where it covers few of these pins (Minecraft `[x, z]`). */
export function shapeRegions(pins: number[][]): RegionShape[] {
    return BORDERS.map(({ region, border }) => ({ region, border, name: roomForName(border, region.name.length, pins) }));
}

export function isInside([x, z]: number[], outline: Spot[]) {
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [toX, toZ] = outline[i];
        const [fromX, fromZ] = outline[j];
        if (toZ > z !== fromZ > z && x < ((fromX - toX) * (z - toZ)) / (fromZ - toZ) + toX) inside = !inside;
    }
    return inside;
}

/** The region a spot is in, by the border you see on the map. */
export function regionAt(spot: number[], regions: RegionShape[]): RegionShape | undefined {
    return regions.find(({ border }) => isInside(spot, border));
}
