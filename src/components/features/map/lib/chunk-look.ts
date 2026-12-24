/** How a piece of a layer looks while it grows into place. */
export interface ChunkLook {
    scale: number;
    opacity: number;
}

/** The part of a pin's drop that a chunk takes to grow, so the ground is there before the pin lands. */
const GROWING = 0.7;

/**
 * `progress` goes from 0 (not there yet) to 1 (in place). A chunk only ever grows, and stops the moment it meets
 * its neighbours. If it bounced or slowed down there, its edges would draw a grid over the map.
 * With reduced motion it only fades in.
 */
export function chunkLook(progress: number, reducedMotion: boolean): ChunkLook {
    if (reducedMotion) return { scale: 1, opacity: Math.min(1, progress) };
    return { scale: Math.min(1, progress / GROWING) ** 1.4, opacity: 1 };
}

const CHUNK_PX = 64;
const MAX_CHUNKS_PER_SIDE = 64;

/** Tiles are cut into chunks of about the same size on screen, however far the map is zoomed in. */
export function chunksPerSide(tileSizePx: number): number {
    const halvings = Math.max(0, Math.round(Math.log2(tileSizePx / CHUNK_PX)));
    return Math.min(MAX_CHUNKS_PER_SIDE, 2 ** halvings);
}
