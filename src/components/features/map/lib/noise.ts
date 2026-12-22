/** A random number from 0 to 1 that's always the same for the same spot. */
export function hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

export const ease = (t: number) => t * t * (3 - 2 * t);

/** Smooth noise from -1 to 1. */
export function noise(x: number, y: number) {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [ease(x - left), ease(y - top)];
    const above = hash(left, top) * (1 - u) + hash(left + 1, top) * u;
    const below = hash(left, top + 1) * (1 - u) + hash(left + 1, top + 1) * u;
    return (above * (1 - v) + below * v) * 2 - 1;
}
