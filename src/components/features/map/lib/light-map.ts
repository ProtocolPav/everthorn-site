import { ease, hash, noise } from "@/components/features/map/lib/noise.ts";

/** How densely the world is built, as a picture (`public/map/lights.png`). One pixel is a cell of this many blocks. */
export const CELL = 8;
/** Where the picture starts, in blocks: the same for x and z. */
export const WORLD_START = -2304;
/** Cells along each side. */
export const CELLS = 576;

/** Densities are saved this many times larger, to fit in a picture's 0 to 255. Spots too, or small errors would move them. */
export const DENSITY_SCALE = 10;
export const SPOT_SCALE = 4;
/** Saved for a cell without open ground. A lamp there only gives light, and is not seen itself. */
export const NO_SPOT = CELL * CELL;

/** What the picture says about each cell. */
export interface Density {
    /** How built up the whole area around it is: this is what makes a town. */
    wide: ArrayLike<number>;
    /** How built up the cell itself is. */
    fine: ArrayLike<number>;
    /** The block in it where a lamp would stand, counted in rows. */
    spots: ArrayLike<number>;
}

/** One light on the map. */
export interface Lamp {
    x: number;
    z: number;
    /** How far its light falls, in blocks. */
    reach: number;
    /** 0 to 1. */
    strength: number;
    /** Lamps go on one by one while it gets dark: this one when so many lights are on, 0 to 1. */
    wakes: number;
    /** Whether it's also seen itself, as a point of light. With all of them, a street would be full of bright pixels. */
    isPoint: boolean;
    /** The colour of its light. */
    kind: "amber" | "warm" | "cool";
}

/** Near a pin a little is enough to count as built. Out in the wild it has to be clear, or odd rocks light up. */
const ENOUGH = { near: 0.9, wild: 4.8 };
/** From just enough to fully lit. */
const RISE = 3;
/** Up to the first distance from a pin counts as near, from the second as wild. In blocks. */
const NEAR = [90, 240];
/**
 * At most one lamp in every cell. In the busiest streets nearly all have one, so their light runs together. Towards
 * the edge of a town they get fewer and fainter, because evenly spread lamps look like dots and not like a town.
 */
const LAMPS = { most: 1, shortest: 11, longest: 38, faintest: 0.35, brightest: 0.95, points: 0.45 };
/** From here on a cell is as busy as it gets. */
const BUSY = { least: 1.5, most: 7 };
/** Towns have brighter and darker quarters, about this many cells wide. */
const QUARTER = 9;
/** The light a town's lamps throw around together: how far it goes in cells, and how fast it adds up. */
const GLOW = { spread: 2.2, gain: 0.42 };
/** Every pin has a light, however little is found there. */
const PIN_LAMP = { reach: 18, strength: 0.75 };
/** Lamps take this long to go on, as a share of all lights going on. */
const WAKING = 0.22;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => ease(clamp(value));

/** Always the same for the same cell, and different for each `use`. */
const chance = (column: number, row: number, use: number) => hash(column + use * 1009, row);

/** How bright a lamp is, 0 to 1, when so many of all `lights` are on. */
export function lampLight({ wakes }: Pick<Lamp, "wakes">, lights: number) {
    return smoothstep((lights - wakes * (1 - WAKING)) / WAKING);
}

/** How surely each cell is part of a town, 0 to 1. `builds` are the pins' Minecraft `[x, z]`. */
export function findTowns(density: Density, builds: number[][]): Float32Array {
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

/** All lamps of the world. Until the density is known, only the pins have one. */
export function placeLamps(density: Density | null, towns: Float32Array | null, builds: number[][]): Lamp[] {
    const lamps: Lamp[] = builds.map(([x, z]) => ({ x, z, ...PIN_LAMP, wakes: chance(x, z, 5) * 0.4, isPoint: false, kind: "warm" }));
    if (!density || !towns) return lamps;
    for (let i = 0; i < CELLS * CELLS; i++) {
        if (towns[i] < 0.1) continue;
        const [column, row] = [i % CELLS, Math.floor(i / CELLS)];
        const busy = smoothstep((density.fine[i] / DENSITY_SCALE - BUSY.least) / (BUSY.most - BUSY.least));
        const quarter = smoothstep(noise(column / QUARTER, row / QUARTER) * 1.5 - 0.25);
        // Squared, so land that only looks a little built up stays dark
        const life = towns[i] ** 2 * busy * (0.4 + 0.6 * quarter);
        if (chance(column, row, 1) > life * LAMPS.most) continue;
        const hasSpot = density.spots[i] < NO_SPOT;
        const spot = hasSpot ? density.spots[i] : (CELL * CELL + CELL) / 2;
        // Mostly small ones, with a large one here and there where it's busy
        const size = chance(column, row, 3) ** 4 * (0.4 + 0.6 * life);
        const colour = chance(column, row, 6);
        lamps.push({
            x: WORLD_START + column * CELL + (spot % CELL) + 0.5,
            z: WORLD_START + row * CELL + Math.floor(spot / CELL) + 0.5,
            reach: LAMPS.shortest + (LAMPS.longest - LAMPS.shortest) * size,
            strength: LAMPS.faintest + (LAMPS.brightest - LAMPS.faintest) * Math.max(size, life * chance(column, row, 4)),
            wakes: chance(column, row, 5),
            isPoint: hasSpot && chance(column, row, 7) < LAMPS.points,
            kind: colour < 0.66 ? "amber" : colour < 0.96 ? "warm" : "cool",
        });
    }
    return lamps;
}

/** How much light all lamps together throw on each cell, 0 to 1. Where many stand close it becomes one light. */
export function gatherLight(lamps: Lamp[]): Float32Array {
    const light = new Float32Array(CELLS * CELLS);
    const reach = Math.ceil(GLOW.spread * 2.5);
    for (const { x, z, strength } of lamps) {
        const [column, row] = [(x - WORLD_START) / CELL - 0.5, (z - WORLD_START) / CELL - 0.5];
        for (let r = Math.max(0, Math.round(row) - reach); r <= Math.min(CELLS - 1, Math.round(row) + reach); r++) {
            for (let c = Math.max(0, Math.round(column) - reach); c <= Math.min(CELLS - 1, Math.round(column) + reach); c++) {
                light[r * CELLS + c] += strength * Math.exp(-((c - column) ** 2 + (r - row) ** 2) / 2 / GLOW.spread ** 2);
            }
        }
    }
    // Squared, so a few lamps stay a few lamps, and only a crowd lights up everything
    return light.map((sum) => (1 - Math.exp(-sum * GLOW.gain)) ** 2);
}
