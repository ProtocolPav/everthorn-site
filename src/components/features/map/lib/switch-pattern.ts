/** Where a patch starts, as parts of the screen. */
interface Seed {
    left: number;
    top: number;
}

/** The order in which spots on the screen get their turn. */
export interface SwitchPattern {
    seeds: Seed[];
    /** How much the edges of the patches wander. 0 for round patches. */
    wander: number;
}

/** One ripple from the middle of the screen. */
export const FROM_THE_MIDDLE: SwitchPattern = { seeds: [{ left: 0.5, top: 0.5 }], wander: 0 };

/** A few patches in random places that keep their distance from each other, and flow into one another. */
export function createPatches(): SwitchPattern {
    const seeds: Seed[] = [];
    while (seeds.length < 5) {
        const candidates = Array.from({ length: 12 }, () => ({ left: Math.random(), top: Math.random() }));
        const room = (seed: Seed) => Math.min(1, ...seeds.map((other) => Math.hypot(seed.left - other.left, seed.top - other.top)));
        seeds.push(candidates.reduce((best, seed) => (room(seed) > room(best) ? seed : best)));
    }
    return { seeds, wander: 0.16 };
}

let latest = FROM_THE_MIDDLE;

/** A layer is about to appear. Its pins ask for the same pattern with `latestPattern`. */
export function nextPattern(): SwitchPattern {
    latest = createPatches();
    return latest;
}

export function latestPattern(): SwitchPattern {
    return latest;
}

/** Smooth hills and dips of about 100 pixels wide, between -1 and 1. */
function hills(x: number, y: number) {
    return (Math.sin(x / 41 + 2 * Math.sin(y / 67)) + Math.sin(y / 37 + 2 * Math.sin(x / 59))) / 2;
}

/** A function that says when it's a spot's turn: 0 for the first ones, 1 for the last. All in pixels. */
export function createTurns({ seeds, wander }: SwitchPattern, [width, height]: number[]): (x: number, y: number) => number {
    const reach = Math.hypot(width, height) / 2;
    const raw = (x: number, y: number) => {
        const nearest = Math.min(...seeds.map(({ left, top }) => Math.hypot(x - left * width, y - top * height) / reach));
        return nearest + wander * hills(x, y);
    };
    // Whatever the pattern, it always takes the same time to fill the screen
    let first = Infinity;
    let last = -Infinity;
    for (let column = 0; column <= 24; column++) {
        for (let row = 0; row <= 24; row++) {
            const turn = raw((column / 24) * width, (row / 24) * height);
            first = Math.min(first, turn);
            last = Math.max(last, turn);
        }
    }
    return (x, y) => Math.min(1, Math.max(0, (raw(x, y) - first) / (last - first)));
}
