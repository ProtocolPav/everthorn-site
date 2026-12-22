import { AIR, TOWN_BLOCKS } from "@/components/features/landing-page/lib/town-blocks.ts";

/** The space the town is built in, in blocks. */
export const GRID = { x: 80, y: 76, z: 80 } as const;

const CELLS = GRID.x * GRID.y * GRID.z;
const MAX_LIGHT = 15;

export type Cell = [number, number, number];

export function cellIndex(x: number, y: number, z: number): number {
    return x + GRID.x * (z + GRID.z * y);
}

export function inGrid(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < GRID.x && y < GRID.y && z < GRID.z;
}

/** Block ids for every cell. Outside the grid everything is air. */
export class TownGrid {
    readonly ids: Uint8Array;

    constructor(ids: Uint8Array = new Uint8Array(CELLS)) {
        this.ids = ids;
    }

    get(x: number, y: number, z: number): number {
        return inGrid(x, y, z) ? this.ids[cellIndex(x, y, z)] : AIR;
    }

    set(x: number, y: number, z: number, id: number) {
        if (inGrid(x, y, z)) this.ids[cellIndex(x, y, z)] = id;
    }

    isSolid(x: number, y: number, z: number): boolean {
        return TOWN_BLOCKS[this.get(x, y, z)].solid;
    }

    clone(): TownGrid {
        return new TownGrid(this.ids.slice());
    }
}

export interface TownLight {
    sky: Uint8Array;
    block: Uint8Array;
}

/** Spreads light outwards one block at a time, losing one level per block, as the game does. */
function flood(grid: TownGrid, levels: Uint8Array, queue: number[]) {
    const steps = [1, -1, GRID.x, -GRID.x, GRID.x * GRID.z, -GRID.x * GRID.z];
    for (let head = 0; head < queue.length; head++) {
        const from = queue[head];
        const next = levels[from] - 1;
        if (next <= 0) continue;
        const x = from % GRID.x;
        const z = Math.floor(from / GRID.x) % GRID.z;
        for (let i = 0; i < 6; i++) {
            if ((i === 0 && x === GRID.x - 1) || (i === 1 && x === 0) || (i === 2 && z === GRID.z - 1) || (i === 3 && z === 0)) continue;
            const to = from + steps[i];
            if (to < 0 || to >= CELLS || levels[to] >= next || TOWN_BLOCKS[grid.ids[to]].solid) continue;
            levels[to] = next;
            queue.push(to);
        }
    }
}

/** Sky light falls straight down and spreads under roofs; block light spreads from lanterns and windows. */
export function lightTown(grid: TownGrid): TownLight {
    const sky = new Uint8Array(CELLS);
    const block = new Uint8Array(CELLS);
    const skyQueue: number[] = [];
    const blockQueue: number[] = [];

    for (let z = 0; z < GRID.z; z++) {
        for (let x = 0; x < GRID.x; x++) {
            let open = true;
            for (let y = GRID.y - 1; y >= 0; y--) {
                const index = cellIndex(x, y, z);
                const def = TOWN_BLOCKS[grid.ids[index]];
                if (def.solid) open = false;
                if (open) sky[index] = MAX_LIGHT;
                if (def.light > 0) {
                    block[index] = def.light;
                    blockQueue.push(index);
                }
            }
        }
    }

    // Only the edges of open sky can spread into shade, so only they start the flood.
    for (let y = 0; y < GRID.y; y++) {
        for (let z = 1; z < GRID.z - 1; z++) {
            for (let x = 1; x < GRID.x - 1; x++) {
                const index = cellIndex(x, y, z);
                if (sky[index] !== MAX_LIGHT) continue;
                if (sky[index + 1] && sky[index - 1] && sky[index + GRID.x] && sky[index - GRID.x]) continue;
                skyQueue.push(index);
            }
        }
    }

    flood(grid, sky, skyQueue);
    flood(grid, block, blockQueue);
    return { sky, block };
}

export interface TownHit {
    /** The block that was hit. */
    cell: Cell;
    /** The empty cell in front of the face that was hit. */
    before: Cell;
}

/** Follows a ray through the grid, cell by cell, to the first block it meets. */
export function castRay(origin: Cell, direction: Cell, isFilled: (x: number, y: number, z: number) => boolean, reach = 400): TownHit | null {
    const cell = origin.map(Math.floor) as Cell;
    const step = direction.map(Math.sign) as Cell;
    const delta = direction.map((d) => (d === 0 ? Infinity : Math.abs(1 / d))) as Cell;
    const next = origin.map((o, i) => {
        if (direction[i] === 0) return Infinity;
        return (step[i] > 0 ? cell[i] + 1 - o : o - cell[i]) * delta[i];
    }) as Cell;

    let before = [...cell] as Cell;
    let travelled = 0;
    while (travelled < reach) {
        if (inGrid(...cell) && isFilled(...cell)) return { cell, before };
        before = [...cell] as Cell;
        const axis = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
        travelled = next[axis];
        cell[axis] += step[axis];
        next[axis] += delta[axis];
    }
    return null;
}
