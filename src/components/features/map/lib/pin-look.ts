/** How a pin is drawn right now, compared to how it normally looks. */
export interface PinLook {
    scale: number;
    /** Taller than 1, or squashed below it. It gets narrower or wider to match, and its foot stays put. */
    stretch: number;
    /** Pixels above the ground. */
    lift: number;
    opacity: number;
    /** Drawn over the pins around it. */
    onTop: boolean;
}

/** How a pin or group looks from groups splitting and merging. */
export type MotionLook = Pick<PinLook, "scale" | "lift" | "opacity">;

interface PinState {
    /** 0 is hidden, 1 is shown, and anything between is on its way. */
    shown: number;
    /** How much its own kind is being pointed out, 0 to 1. */
    pointedOut: number;
    /** How much any kind is being pointed out, 0 to 1. */
    anyPointedOut: number;
    /** Leaves out all movement. */
    reducedMotion: boolean;
}

const DROP_PX = 28;
const SQUASH = 0.28;
const GROWTH = 0.25;
const DIMMED_OPACITY = 0.3;
/** The part of the drop spent falling. The rest is the landing. */
const FALLING = 0.55;

/** How long one pin takes to drop in and settle. */
export const DROP_MS = 400;
/** After a slow frame, animations carry on from where they were instead of skipping ahead. */
export const LONGEST_FRAME_MS = 40;
/** How much later the pins at the corners of the screen start than the ones in the middle. */
const RIPPLE_MS = 440;
/** Up to this much extra wait per pin, so they patter down instead of landing in neat rings. */
const PATTER_MS = 110;
export const ENTRANCE_MS = DROP_MS + RIPPLE_MS + PATTER_MS;

/** A number from 0 to 1 that's always the same for a pin, but looks random between pins. */
export function patterOf(id: string): number {
    let hash = 2166136261;
    for (const letter of id) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32;
}

/**
 * How far in a pin is (0 to 1) when its kind is `progress` along (0 to 1). Pins come in one after another from
 * the middle of the screen outwards, and leave the other way round. `distance` is 0 in the middle, 1 at the corners.
 */
export function rippled(progress: number, distance: number, patter: number): number {
    const delay = Math.min(1, distance) * RIPPLE_MS + patter * PATTER_MS;
    return Math.min(1, Math.max(0, (progress * ENTRANCE_MS - delay) / DROP_MS));
}

/** Falls faster and faster, squashes as it lands, and springs back up. */
function drop(t: number): { lift: number; stretch: number } {
    if (t < FALLING) return { lift: DROP_PX * (1 - (t / FALLING) ** 2), stretch: 1 };
    const landed = (t - FALLING) / (1 - FALLING);
    return { lift: 0, stretch: 1 - SQUASH * Math.sin(2 * Math.PI * landed) * (1 - landed) };
}

export function pinLook({ shown, pointedOut, anyPointedOut, reducedMotion }: PinState): PinLook {
    const dimmed = Math.max(0, anyPointedOut - pointedOut);
    return {
        ...(reducedMotion ? { lift: 0, stretch: 1 } : drop(shown)),
        scale: reducedMotion ? 1 : 1 + GROWTH * pointedOut,
        opacity: Math.min(1, shown * 4) * (1 - (1 - DIMMED_OPACITY) * dimmed),
        onTop: pointedOut > 0,
    };
}
