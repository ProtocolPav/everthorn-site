import { ease, hash } from "@/components/features/map/lib/noise.ts";

/** Hills this many cells wide, with smaller ones on top. All fit into the picture a whole number of times. */
const HILLS = [
    { size: 32, strength: 1 },
    { size: 16, strength: 0.6 },
    { size: 8, strength: 0.32 },
    { size: 4, strength: 0.14 },
];

/**
 * Cloud shapes for a square of `side` × `side` cells, from 0 to 255, that continues seamlessly on the other side.
 * Every value is equally common, so clouds over a third of the sky are simply the highest third.
 */
export function cloudNoise(side: number, seed: number): Uint8Array {
    const heights = new Float32Array(side * side);
    HILLS.forEach(({ size, strength }, use) => {
        const points = side / size;
        const height = Array.from({ length: points * points }, (_, i) => hash(i % points, Math.floor(i / points) + (seed * 10 + use) * 1009));
        for (let row = 0; row < side; row++) {
            const top = Math.floor(row / size);
            const v = ease(row / size - top);
            for (let column = 0; column < side; column++) {
                const left = Math.floor(column / size);
                const u = ease(column / size - left);
                const right = (left + 1) % points;
                const below = (top + 1) % points;
                const upper = height[top * points + left] * (1 - u) + height[top * points + right] * u;
                const lower = height[below * points + left] * (1 - u) + height[below * points + right] * u;
                heights[row * side + column] += (upper * (1 - v) + lower * v) * strength;
            }
        }
    });

    const sorted = heights.slice().sort();
    const steps = Array.from({ length: 255 }, (_, i) => sorted[Math.floor(((i + 1) / 256) * sorted.length)]);
    return Uint8Array.from(heights, (value) => {
        // How many steps it's above
        let [low, high] = [0, steps.length];
        while (low < high) {
            const middle = (low + high) >> 1;
            if (steps[middle] <= value) low = middle + 1;
            else high = middle;
        }
        return low;
    });
}
