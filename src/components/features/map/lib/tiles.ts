import { MAP_ZOOM, VIEW_RESOLUTIONS } from "@/components/features/map/lib/projections.ts";

const TILE_SIZE = 256;

/** A layer's tile address, with `{z}/{x}/{y}` still to fill in. */
export function tileUrlTemplate(layer: string): string {
    // Tiles go through the /api/geode proxy route. In dev, use the production proxy.
    const base = import.meta.env.DEV ? "https://everthorn.net/api/geode" : "/api/geode";
    return `${base}/maps/${layer}/{z}/{x}/{y}`;
}

export interface PreviewTile {
    z: number;
    x: number;
    y: number;
    /** Pixels from the middle of the window to the tile's top left corner. */
    left: number;
    top: number;
}

/** The tiles that fill a small window of `width` × `height` pixels around a Minecraft `[x, z]`. */
export function previewTiles([x, z]: number[], zoom: number, width: number, height: number): PreviewTile[] {
    const level = Math.min(Math.max(Math.round(zoom), MAP_ZOOM.min), MAP_ZOOM.maxNative);
    const centerX = x / VIEW_RESOLUTIONS[level];
    const centerY = z / VIEW_RESOLUTIONS[level];
    const first = (center: number, size: number) => Math.floor((center - size / 2) / TILE_SIZE);
    const last = (center: number, size: number) => Math.ceil((center + size / 2) / TILE_SIZE) - 1;

    const tiles: PreviewTile[] = [];
    for (let tileY = first(centerY, height); tileY <= last(centerY, height); tileY++) {
        for (let tileX = first(centerX, width); tileX <= last(centerX, width); tileX++) {
            tiles.push({
                z: level,
                x: tileX,
                y: tileY,
                left: Math.round(tileX * TILE_SIZE - centerX),
                top: Math.round(tileY * TILE_SIZE - centerY),
            });
        }
    }
    return tiles;
}
