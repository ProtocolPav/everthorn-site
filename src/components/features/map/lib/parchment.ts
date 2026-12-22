/** A pin's place in the scene, and how much of the ground around it is parchment (0 to 1). */
export interface ParchmentSpot {
    /** The middle of the pin and its name together. */
    x: number;
    y: number;
    /** How wide its name is. */
    nameWidth: number;
    hidden: number;
}

/** How wildly the coastlines wander. At 0 they run straight down the middle between two pins. */
const WILDNESS = 1.5;
/** How sharply one area gives way to the next, in pixels. */
const SOFTNESS = 5;
/** How far the colour has to travel from a pin to fill its area, in pixels. */
const REACH = 45;

function hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

/** Smooth noise from -1 to 1. The same spot always gives the same value, so the coastlines hold still. */
function noise(x: number, y: number) {
    const [cellX, cellY] = [Math.floor(x), Math.floor(y)];
    const ease = (t: number) => t * t * (3 - 2 * t);
    const [u, v] = [ease(x - cellX), ease(y - cellY)];
    const top = hash(cellX, cellY) * (1 - u) + hash(cellX + 1, cellY) * u;
    const bottom = hash(cellX, cellY + 1) * (1 - u) + hash(cellX + 1, cellY + 1) * u;
    return (top * (1 - v) + bottom * v) * 2 - 1;
}

/**
 * How hard it is for a pin's area to reach a point: bays where it's high, headlands where it's low.
 * Every pin has its own, in large sweeps with smaller and smaller ones on top, like a real coast.
 */
export function roughness(x: number, y: number, pin: number) {
    const [px, py] = [x + pin * 1000, y + pin * 700];
    const coast = 0.6 * noise(px / 34, py / 34) + 0.3 * noise(px / 14, py / 14) + 0.18 * noise(px / 5, py / 5);
    return Math.exp(WILDNESS * coast);
}

/** How far a point is outside a box, 0 when it's inside. */
function outside(x: number, y: number, halfWidth: number, top: number, bottom: number) {
    return Math.hypot(Math.max(Math.abs(x) - halfWidth, 0), Math.max(top - y, y - bottom, 0));
}

/**
 * Whether a point of the scene is parchment (above 0) or map (below 0). Values near 0 are the coast.
 * Areas grow from the pins and their names, so those always stay on their own ground, and flow into
 * each other where neighbours match. While a pin is being shown, its colour spreads outwards from it.
 *
 * `rough` holds the `roughness` of this point for each pin.
 */
export function parchmentAt(x: number, y: number, spots: ParchmentSpot[], rough: ArrayLike<number>, roughStart = 0) {
    let total = 0;
    let hidden = 0;
    let nearest = Infinity;
    for (let i = 0; i < spots.length; i++) {
        const spot = spots[i];
        const [dx, dy] = [x - spot.x, y - spot.y];
        const toPin = outside(dx, dy, 19, -36, 10);
        // A shown pin's name has a label of its own, so the paper may run underneath it
        const toName = outside(dx, dy, spot.nameWidth / 2 + 2, 12, 34) + (1 - spot.hidden) * 12;
        const distance = Math.min(toPin, toName) * rough[roughStart + i];
        const weight = Math.exp(-distance / SOFTNESS);
        total += weight;
        hidden += weight * spot.hidden;
        nearest = Math.min(nearest, distance);
    }
    const share = total > 0 ? hidden / total : 0;
    // Nothing at the start and end of a change; in between, what's close to the pin goes first
    const spread = 4 * share * (1 - share) * (Math.min(nearest / REACH, 1) - 0.5);
    return share - 0.5 + spread * 0.9;
}
