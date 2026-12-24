import { blur, type WorldPicture } from "./find-built.ts";

/** Each from 0 to 1 for every cell. Where it's neither cold nor dry, it rains. */
export interface Climate {
    cold: Float32Array;
    dry: Float32Array;
    water: Float32Array;
    /** Cherry groves. */
    blossom: Float32Array;
}

type Ground = "cold" | "dry" | "water" | "other" | "unknown";

/** How far one biome reaches into the next, in cells. It also hides beaches, and buildings of snow-white stone. */
const SPREAD = 4;
/** Land nobody has been to takes after what's this far around it, in cells. */
const FAR_SPREAD = 16;
const FAR_WEIGHT = 0.03;
/** The sea belongs to the land next to it, unless that's far away. */
const WATER_WEIGHT = 0.3;
/** From this share of snow or sand it starts to count, and from the second it's all that falls. */
const SHARE = [0.32, 0.55];

/** What a colour of the map is made of. */
export function groundOf(r: number, g: number, b: number, a: number): Ground {
    if (a < 200) return "unknown";
    const [darkest, brightest] = [Math.min(r, g, b), Math.max(r, g, b)];
    const isSnow = darkest > 190 && brightest - darkest < 35;
    const isIce = b > 215 && g > 160 && r > 125 && b - r < 125;
    if (isSnow || isIce) return "cold";
    if (b > r * 1.6 && b > g * 1.15) return "water";
    const isSand = r > 175 && g > 155 && b > 110 && r - b > 30 && r >= g;
    // Red sand and the many browns of a mesa
    const isMesa = r > 85 && r - g > 30 && r > b * 1.6;
    // Dry yellow grass
    const isSavanna = r > 125 && r >= g * 0.98 && b < r * 0.65;
    return isSand || isMesa || isSavanna ? "dry" : "other";
}

/** The pink leaves of cherry trees. */
export function isBlossom(r: number, g: number, b: number, a: number) {
    return a >= 200 && r > 140 && r - g > 24 && b - g > 6 && r >= b && r - b < 75;
}
/** From this share of pink leaves around a cell it's a grove, not a pink roof. The second is the middle of one. */
const GROVE = [0.12, 0.35];
const GROVE_SPREAD = 2;

const smooth = (value: number, [from, to]: readonly number[]) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
};

/** The climate of a square picture of the world, in cells of `cell` pixels. */
export function findClimate({ width, data }: WorldPicture, cell: number): Climate {
    const side = Math.floor(width / cell);
    const make = () => new Float32Array(side * side);
    const [known, cold, dry, water, pink] = [make(), make(), make(), make(), make()];
    for (let y = 0; y < side * cell; y++) {
        for (let x = 0; x < side * cell; x++) {
            const p = (y * width + x) * 4;
            const ground = groundOf(data[p], data[p + 1], data[p + 2], data[p + 3]);
            if (ground === "unknown") continue;
            const i = Math.floor(y / cell) * side + Math.floor(x / cell);
            const part = 1 / cell ** 2;
            known[i] += ground === "water" ? part * WATER_WEIGHT : part;
            if (isBlossom(data[p], data[p + 1], data[p + 2], data[p + 3])) pink[i] += part;
            if (ground === "cold") cold[i] += part;
            if (ground === "dry") dry[i] += part;
            if (ground === "water") water[i] += part;
        }
    }

    const around = (grid: Float32Array) => {
        const far = blur(grid, side, FAR_SPREAD);
        return blur(grid, side, SPREAD).map((value, i) => value + far[i] * FAR_WEIGHT);
    };
    const all = around(known);
    const shareOf = (grid: Float32Array) =>
        around(grid).map((value, i) => smooth(all[i] > 0 ? value / all[i] : 0, SHARE));
    return { cold: shareOf(cold), dry: shareOf(dry), water, blossom: blur(pink, side, GROVE_SPREAD).map((share) => smooth(share, GROVE)) };
}
