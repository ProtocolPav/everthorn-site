/** How quickly the camera catches up. Lower is tighter. */
const CATCH_UP_MS = 220;
/** Closer than this, in pixels, it holds still. */
const CLOSE_ENOUGH = 0.4;

interface CameraStep {
    center: number[];
    target: number[];
    /** Blocks per pixel. */
    resolution: number;
    /** The screen's size in pixels. */
    size: number[];
    elapsedMs: number;
    reducedMotion: boolean;
}

/** Where the camera goes next to follow a target, or `null` when it's there. It glides, except over long distances. */
export function followStep({ center, target, resolution, size, elapsedMs, reducedMotion }: CameraStep): number[] | null {
    const [dx, dz] = [target[0] - center[0], target[1] - center[1]];
    const distance = Math.hypot(dx, dz) / resolution;
    if (distance < CLOSE_ENOUGH) return null;
    // A glide this far would only show blurry, unloaded map
    if (reducedMotion || distance > 3 * Math.hypot(size[0], size[1])) return target;
    const share = 1 - Math.exp(-elapsedMs / CATCH_UP_MS);
    return [center[0] + dx * share, center[1] + dz * share];
}
