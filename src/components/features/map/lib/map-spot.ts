/** A spot on the map, as a visitor sees it. */
export interface MapSpot {
    x: number;
    z: number;
    /** The map only knows a rough height for each layer. */
    y: number;
    layer: string;
    /** On the scale of the `?zoom=` link (-5 to 6). */
    zoom: number;
}

/** "1340 80 1026", as Minecraft commands take them. */
export function spotCoordinates({ x, y, z }: Pick<MapSpot, "x" | "y" | "z">): string {
    return `${x} ${y} ${z}`;
}

export function teleportCommand(spot: Pick<MapSpot, "x" | "y" | "z">): string {
    return `/tp @s ${spotCoordinates(spot)}`;
}

/** Opens the map on the same spot, layer and zoom. The layer is always there: visitors may have saved another one. */
export function spotLink({ x, z, layer, zoom }: Omit<MapSpot, "y">, origin: string): string {
    return `${origin}/map?x=${x}&z=${z}&zoom=${Math.round(zoom * 10) / 10}&layer=${layer}`;
}
