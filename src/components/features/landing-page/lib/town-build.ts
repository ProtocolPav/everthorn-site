import { AIR, TOWN_BLOCKS } from "@/components/features/landing-page/lib/town-blocks.ts";
import { GRID, lightTown, type Cell, type TownLight } from "@/components/features/landing-page/lib/town-grid.ts";
import { meshCells, type MeshData } from "@/components/features/landing-page/lib/town-mesh.ts";
import { planTown, planYourHouse } from "@/components/features/landing-page/lib/town-plan.ts";
import { TOWN_CENTRE } from "@/components/features/landing-page/config/town-spots.ts";

/** Everything the page needs to draw the town and let visitors build on it. Plain arrays, so a worker can hand it over. */
export interface TownData {
    town: MeshData;
    water: MeshData;
    house: MeshData;
    /** The town's block ids, without the house. */
    ids: Uint8Array;
    /** The same with the finished house. */
    housedIds: Uint8Array;
    light: TownLight;
}

const CHUNK = 8;

/** The town loads like a world does: chunk by chunk from the middle, each from the ground up. */
function chunkBirth(x: number, y: number, z: number): number {
    const chunk = Math.hypot((Math.floor(x / CHUNK) + 0.5) * CHUNK - TOWN_CENTRE.x, (Math.floor(z / CHUNK) + 0.5) * CHUNK - TOWN_CENTRE.z);
    const jitter = (((x * 73) ^ (y * 151) ^ (z * 199)) & 15) / 15;
    return Math.min(1, (chunk / 48) * 0.56 + (y / GRID.y) * 0.4 + jitter * 0.04);
}

export function buildTown(): TownData {
    const grid = planTown();
    const light = lightTown(grid);
    const solid: Cell[] = [];
    const liquid: Cell[] = [];
    for (let y = 0; y < GRID.y; y++) {
        for (let z = 0; z < GRID.z; z++) {
            for (let x = 0; x < GRID.x; x++) {
                const id = grid.get(x, y, z);
                if (id !== AIR) (TOWN_BLOCKS[id].liquid ? liquid : solid).push([x, y, z]);
            }
        }
    }

    const source = { grid, light, birthOf: chunkBirth, covers: (x: number, y: number, z: number) => grid.isSolid(x, y, z) };
    const town = meshCells(source, solid).finish();
    const water = meshCells(source, liquid).finish();

    const plan = planYourHouse();
    const housed = grid.clone();
    const births = new Map<string, number>();
    plan.forEach(({ cell, id }, i) => {
        housed.set(...cell, id);
        births.set(cell.join(), i / plan.length);
    });
    const house = meshCells(
        {
            grid: housed,
            light: lightTown(housed),
            birthOf: (...cell) => births.get(cell.join()) ?? 0,
            // A wall stays drawn until the block that covers it has been placed.
            covers: (x, y, z, birth) => housed.isSolid(x, y, z) && (births.get([x, y, z].join()) ?? 0) <= birth,
        },
        plan.map(({ cell }) => cell),
    ).finish();

    return { town, water, house, ids: grid.ids, housedIds: housed.ids, light };
}
