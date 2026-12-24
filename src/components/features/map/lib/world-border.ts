import type { Coordinate } from "ol/coordinate";

import type { WorldOut } from "@/api/nexuscore/model";
import { layerDimension, type DimensionId } from "@/lib/dimensions.ts";

/** Blocks from spawn to the border, for every dimension NexusCore gives no size for. */
export const FALLBACK_BORDER = 2000;

const BORDER_FIELDS = {
    "minecraft:overworld": "overworld_border",
    "minecraft:nether": "nether_border",
    "minecraft:the_end": "end_border",
} as const satisfies Record<DimensionId, keyof WorldOut>;

/** Blocks from spawn to the border of what a map layer shows. */
export function borderRadius(world: Partial<WorldOut> | undefined, layer: string): number {
    const size = world?.[BORDER_FIELDS[layerDimension(layer) ?? "minecraft:overworld"]];
    return size && size > 0 ? size : FALLBACK_BORDER;
}

/** How far the map gives while someone pulls it over the border, in px. */
const GIVE = 30;

/** The nearest place inside the round border. While the map moves, it gives a little instead of stopping dead. */
export function keepInside([x, y]: Coordinate, radius: number, resolution: number, isMoving: boolean): Coordinate {
    const distance = Math.hypot(x, y);
    if (distance <= radius) return [x, y];
    const give = GIVE * resolution;
    const allowed = radius + (isMoving ? give * Math.log(1 + (distance - radius) / give) : 0);
    return [(x / distance) * allowed, (y / distance) * allowed];
}
