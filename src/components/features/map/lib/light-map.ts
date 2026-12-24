import { ease, hash, noise } from "@/components/features/map/lib/noise.ts";

/** How densely the world is built, as a picture (`public/map/lights.png`). One pixel is a cell of this many blocks. */
export const CELL = 8;
/** Where the picture starts, in blocks: the same for x and z. */
export const WORLD_START = -2304;
/** Cells along each side. */
export const CELLS = 576;

/** Densities are saved this many times larger, to fit in a picture's 0 to 255. */
export const DENSITY_SCALE = 10;

/** What the picture says about each cell. */
export interface Density {
    /** How built up the whole area around it is: this is what makes a town. */
    wide: ArrayLike<number>;
    /** How built up the cell itself is. */
    fine: ArrayLike<number>;
}

/** Near a pin a little is enough to count as built. Out in the wild it has to be clear, or odd rocks light up. */
const ENOUGH = { near: 0.9, wild: 4.8 };
/** From just enough to fully lit. */
const RISE = 3;
/** Up to the first distance from a pin counts as near, from the second as wild. In blocks. */
const NEAR = [90, 240];
/**
 * At most one lamp in every cell. In the busiest streets nearly all have one, so their light runs together. Towards
 * the edge of a town they get fewer and fainter, because evenly lit towns don't look real.
 */
const LAMPS = { faintest: 0.35, brightest: 0.95 };
/** From here on a cell is as busy as it gets. */
const BUSY = { least: 1.5, most: 7 };
/** Towns have brighter and darker quarters, about this many cells wide. */
const QUARTER = 9;
/** Every pin has a light, however little is found there. */
const PIN_LAMP = 1.6;
/** How far a lamp's light goes, in cells, and how fast the light of several adds up. */
const GLOW = { reach: 5.5, gain: 0.75 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => ease(clamp(value));

/** Always the same for the same cell, and different for each `use`. */
const chance = (column: number, row: number, use: number) => hash(column + use * 1009, row);

/** How surely each cell is part of a town, 0 to 1. `builds` are the pins' Minecraft `[x, z]`. */
function findTowns(density: Density, builds: number[][]): Float32Array {
    const near = new Float32Array(CELLS * CELLS);
    const reach = Math.ceil(NEAR[1] / CELL);
    for (const [x, z] of builds) {
        const [column, row] = [(x - WORLD_START) / CELL - 0.5, (z - WORLD_START) / CELL - 0.5];
        for (let r = Math.max(0, Math.round(row) - reach); r <= Math.min(CELLS - 1, Math.round(row) + reach); r++) {
            for (let c = Math.max(0, Math.round(column) - reach); c <= Math.min(CELLS - 1, Math.round(column) + reach); c++) {
                const away = Math.hypot(c - column, r - row) * CELL;
                const i = r * CELLS + c;
                near[i] = Math.max(near[i], 1 - smoothstep((away - NEAR[0]) / (NEAR[1] - NEAR[0])));
            }
        }
    }
    return near.map((nearness, i) => {
        const enough = ENOUGH.wild + (ENOUGH.near - ENOUGH.wild) * nearness;
        return smoothstep((density.wide[i] / DENSITY_SCALE - enough) / RISE);
    });
}

/** The colours of the towns' lights in a season, and how many cells wide the parts of a town with the same one are. */
export interface Tones {
    colours: readonly (readonly [number, number, number])[];
    patch: number;
}

/** How brightly each cell is lit at night, 0 to 1. Until the density is known, only the pins have some light. */
export function gatherLight(density: Density | null, builds: number[][]): Float32Array {
    return addUp(density, builds, []);
}

/**
 * The colour of the light of each cell, as red, green and blue one after the other. Lamps that stand together have the
 * same of the `tones`, and where the light of several meets, the strongest wins.
 */
export function gatherColours(density: Density | null, builds: number[][], { colours: tones, patch }: Tones): Uint8Array {
    const shares = tones.map(() => new Float32Array(CELLS * CELLS));
    addUp(density, builds, shares, patch);
    const colours = new Uint8Array(CELLS * CELLS * 3);
    for (let i = 0; i < CELLS * CELLS; i++) {
        // To the power of three, or red and green would only make brown
        const parts = shares.map((share) => share[i] ** 3);
        const all = parts.reduce((sum, part) => sum + part, 0);
        if (all === 0) continue;
        for (let part = 0; part < 3; part++) {
            colours[i * 3 + part] = parts.reduce((sum, share, tone) => sum + share * tones[tone][part], 0) / all;
        }
    }
    return colours;
}

/** Adds up the light of all lamps. With `shares`, each lamp also belongs to one of them, like all others in its patch. */
function addUp(density: Density | null, builds: number[][], shares: readonly Float32Array[], patch = 1) {
    const light = new Float32Array(CELLS * CELLS);
    const add = (column: number, row: number, strength: number) => {
        addLamp(light, column, row, strength);
        if (shares.length > 0) addLamp(shares[Math.floor(chance(Math.floor(column / patch), Math.floor(row / patch), 3) * shares.length)], column, row, strength);
    };
    for (const [x, z] of builds) add(Math.floor((x - WORLD_START) / CELL), Math.floor((z - WORLD_START) / CELL), PIN_LAMP);
    if (density) {
        findTowns(density, builds).forEach((town, i) => {
            if (town < 0.1) return;
            const [column, row] = [i % CELLS, Math.floor(i / CELLS)];
            const busy = smoothstep((density.fine[i] / DENSITY_SCALE - BUSY.least) / (BUSY.most - BUSY.least));
            const quarter = smoothstep(noise(column / QUARTER, row / QUARTER) * 1.5 - 0.25);
            // Squared, so land that only looks a little built up stays dark
            const life = town ** 2 * busy * (0.4 + 0.6 * quarter);
            if (chance(column, row, 1) > life) return;
            add(column, row, LAMPS.faintest + (LAMPS.brightest - LAMPS.faintest) * life * chance(column, row, 2));
        });
    }
    // Squared, so a few lamps stay a few lamps, and only a crowd lights up everything
    return light.map((sum) => (1 - Math.exp(-sum * GLOW.gain)) ** 2);
}

/** Like in the game, light gets weaker with every block, and diagonals count double. That makes diamonds. */
function addLamp(light: Float32Array, column: number, row: number, strength: number) {
    const reach = Math.floor(GLOW.reach);
    for (let r = Math.max(0, row - reach); r <= Math.min(CELLS - 1, row + reach); r++) {
        for (let c = Math.max(0, column - reach); c <= Math.min(CELLS - 1, column + reach); c++) {
            const away = Math.abs(c - column) + Math.abs(r - row);
            if (away < GLOW.reach) light[r * CELLS + c] += strength * (1 - away / GLOW.reach);
        }
    }
}
