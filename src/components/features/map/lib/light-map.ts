import { hash } from "@/components/features/map/lib/noise.ts";

/** How densely the world is built, as a picture (`public/map/lights.png`). One pixel is a cell of this many blocks. */
export const CELL = 8;
/** Where the picture starts, in blocks: the same for x and z. */
export const WORLD_START = -2304;
/** Cells along each side. */
export const CELLS = 576;

/** Both are saved this many times larger, to fit in a picture's 0 to 255. */
export const DENSITY_SCALE = 10;

/** How densely each cell is built. */
export interface Density {
    /** Of the whole area around it: this is what makes a town one light. */
    wide: ArrayLike<number>;
    /** Of the cell itself, so streets and squares still show in that light. */
    fine: ArrayLike<number>;
}

/** Near a pin a little is enough to count as built. Out in the wild it has to be clear, or odd rocks light up. */
const ENOUGH = { near: 0.9, wild: 4.8 };
/** From just enough to fully lit. */
const RISE = 3;
/** Up to the first distance from a pin counts as near, from the second as wild. In blocks. */
const NEAR = [90, 240];
/** The faint glow over everything that's built. The lamps stand out from it. */
const GLOW = 0.17;
/**
 * Lamps, at most one in every square of `apart` cells, on its most built-up spot. They differ in size and strength,
 * and some are missing, because evenly lit towns don't look real from above.
 */
const LAMPS = { apart: 6, missing: 0.2, smallest: 1.3, largest: 3.4, faintest: 0.5, brightest: 0.95 };
/** How much of the light depends on the cell itself. */
const GRAIN = 0.45;
const DENSE_CELL = 7;
/** Every pin has at least this much light, however little is found there. */
const PIN_LIGHT = { reach: 40, strength: 0.5 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

/** How brightly each cell is lit at night, 0 to 1. `builds` are the pins' Minecraft `[x, z]`. */
export function lightUp(density: Density | null, builds: number[][]): Float32Array {
    const near = new Float32Array(CELLS * CELLS);
    const light = new Float32Array(CELLS * CELLS);
    const reach = Math.ceil(NEAR[1] / CELL);
    for (const [x, z] of builds) {
        const [column, row] = [(x - WORLD_START) / CELL - 0.5, (z - WORLD_START) / CELL - 0.5];
        for (let r = Math.max(0, Math.round(row) - reach); r <= Math.min(CELLS - 1, Math.round(row) + reach); r++) {
            for (let c = Math.max(0, Math.round(column) - reach); c <= Math.min(CELLS - 1, Math.round(column) + reach); c++) {
                const away = Math.hypot(c - column, r - row) * CELL;
                const i = r * CELLS + c;
                near[i] = Math.max(near[i], 1 - smoothstep((away - NEAR[0]) / (NEAR[1] - NEAR[0])));
                light[i] = Math.max(light[i], clamp(1 - away / PIN_LIGHT.reach) ** 2 * PIN_LIGHT.strength);
            }
        }
    }
    if (!density) return light;

    const built = new Float32Array(CELLS * CELLS);
    for (let i = 0; i < light.length; i++) {
        const enough = ENOUGH.wild + (ENOUGH.near - ENOUGH.wild) * near[i];
        built[i] = smoothstep((density.wide[i] / DENSITY_SCALE - enough) / RISE);
        const grain = 1 - GRAIN + GRAIN * clamp(density.fine[i] / DENSITY_SCALE / DENSE_CELL);
        light[i] = Math.max(light[i], built[i] * grain * GLOW);
    }
    addLamps(light, built, density);
    return light;
}

/** Always the same for the same cell, and different for each `use`. */
const chance = (column: number, row: number, use: number) => hash(column + use * 1009, row);

function addLamps(light: Float32Array, built: Float32Array, density: Density) {
    for (let top = 0; top < CELLS; top += LAMPS.apart) {
        for (let left = 0; left < CELLS; left += LAMPS.apart) {
            if (chance(left, top, 1) < LAMPS.missing) continue;
            let best = -1;
            let most = 0;
            for (let row = top; row < Math.min(CELLS, top + LAMPS.apart); row++) {
                for (let column = left; column < Math.min(CELLS, left + LAMPS.apart); column++) {
                    const i = row * CELLS + column;
                    // A little chance, so lamps don't line up where everything is just as built up
                    const score = built[i] * (density.fine[i] / DENSITY_SCALE + 1 + chance(column, row, 2) * 3);
                    if (score > most) [best, most] = [i, score];
                }
            }
            if (best < 0) continue;
            // Mostly small ones, with a large one here and there
            const size = LAMPS.smallest + (LAMPS.largest - LAMPS.smallest) * chance(left, top, 3) ** 2;
            // Squared, so land that only looks a little built up stays dark
            const strength = built[best] ** 2 * (LAMPS.faintest + (LAMPS.brightest - LAMPS.faintest) * chance(left, top, 4));
            addLamp(light, best % CELLS, Math.floor(best / CELLS), size, strength);
        }
    }
}

function addLamp(light: Float32Array, column: number, row: number, size: number, strength: number) {
    const reach = Math.ceil(size * 2);
    for (let r = Math.max(0, row - reach); r <= Math.min(CELLS - 1, row + reach); r++) {
        for (let c = Math.max(0, column - reach); c <= Math.min(CELLS - 1, column + reach); c++) {
            const falloff = Math.exp(-((c - column) ** 2 + (r - row) ** 2) / size ** 2);
            const i = r * CELLS + c;
            // Lights add up, but never past fully lit
            light[i] = 1 - (1 - light[i]) * (1 - strength * falloff);
        }
    }
}
