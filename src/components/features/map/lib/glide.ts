/** Positions come in every second. Gliding a little longer means a late one doesn't make a player stop and start. */
const GLIDE_MS = 1200;
/** Smaller steps, in pixels, can't be seen, so they aren't worth redrawing the map for. */
const SMALLEST_STEP = 0.25;

/** Where something is on its way from one place to another: at a steady speed, so there's no stop at each new position. */
export function glideTo(from: number[], to: number[], elapsedMs: number): { at: number[]; arrived: boolean } {
    const share = Math.min(1, Math.max(0, elapsedMs) / GLIDE_MS);
    if (share === 1) return { at: to, arrived: true };
    return { at: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share], arrived: false };
}

export function isVisibleStep(from: number[], to: number[], blocksPerPixel: number): boolean {
    return Math.hypot(to[0] - from[0], to[1] - from[1]) >= SMALLEST_STEP * blocksPerPixel;
}
