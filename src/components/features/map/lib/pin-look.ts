/** How a pin is drawn right now, compared to how it normally looks. */
export interface PinLook {
    scale: number;
    /** Pixels above the ground. */
    lift: number;
    opacity: number;
    /** Drawn over the pins around it. */
    onTop: boolean;
}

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

const START_SCALE = 0.5;
const DROP_PX = 12;
const GROWTH = 0.25;
const DIMMED_OPACITY = 0.3;

/** Overshoots a little before it settles, like the pins in the control bar. */
function settle(t: number) {
    const overshoot = 1.7;
    return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
}

export function pinLook({ shown, pointedOut, anyPointedOut, reducedMotion }: PinState): PinLook {
    const dimmed = Math.max(0, anyPointedOut - pointedOut);
    return {
        scale: reducedMotion ? 1 : (START_SCALE + (1 - START_SCALE) * settle(shown)) * (1 + GROWTH * pointedOut),
        lift: reducedMotion ? 0 : DROP_PX * (1 - shown) ** 2,
        opacity: Math.min(1, shown * 2.5) * (1 - (1 - DIMMED_OPACITY) * dimmed),
        onTop: pointedOut > 0,
    };
}
