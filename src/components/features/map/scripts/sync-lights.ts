/**
 * Looks at the overworld map to see where the world is built up and where its lamps would stand, and saves that as a picture for the lights at night.
 *
 * Every production build runs this (see the Dockerfile), so the lights follow what has been built. To update the
 * saved picture, which the dev server uses and builds fall back on, run `bun run sync:lights`. It only reads the
 * site's public map tiles, and writes nothing when that fails.
 */
import { writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

import { CELL, CELLS, DENSITY_SCALE, NO_SPOT, SPOT_SCALE, WORLD_START } from "../lib/light-map.ts";
import { blur, findBuilt, findLampSpots } from "./find-built.ts";

const TILES = "https://everthorn.net/api/geode/maps/overworld";
/** One pixel per block. */
const ZOOM = 6;
const TILE = 256;
const AT_ONCE = 8;
const TIMEOUT_MS = 20_000;
/** With fewer than this, something is wrong with the map. */
const FEWEST_TILES = 100;
const OUTPUT = "public/map/lights.png";

/** How far light spreads, in cells. */
const SPREAD = { wide: 2.4, fine: 1 };

const side = CELLS * CELL;
const first = WORLD_START / TILE;
const perSide = side / TILE;
const world = { width: side, height: side, data: new Uint8Array(side * side * 4) };

async function addTile(column: number, row: number): Promise<boolean> {
    const response = await fetch(`${TILES}/${ZOOM}/${first + column}/${first + row}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    // Outside the rendered world there is no tile
    if (response.status === 404) return false;
    if (!response.ok) throw new Error(`Tile ${first + column}, ${first + row} failed with ${response.status}`);
    const tile = PNG.sync.read(Buffer.from(await response.arrayBuffer()));
    for (let line = 0; line < TILE; line++) {
        world.data.set(tile.data.subarray(line * TILE * 4, (line + 1) * TILE * 4), ((row * TILE + line) * side + column * TILE) * 4);
    }
    return true;
}

const waiting = Array.from({ length: perSide ** 2 }, (_, i) => [i % perSide, Math.floor(i / perSide)] as const);
let tiles = 0;
await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
        for (let next = waiting.pop(); next; next = waiting.pop()) if (await addTile(...next)) tiles++;
    }),
);
if (tiles < FEWEST_TILES) throw new Error(`Only found ${tiles} map tiles`);

const built = findBuilt(world, CELL);
const [wide, fine] = [blur(built, CELLS, SPREAD.wide), blur(built, CELLS, SPREAD.fine)];
const spots = findLampSpots(world, CELL, NO_SPOT);
/** Below this density there never is a lamp. Leaving its spot out makes a much smaller file. */
const LEAST = 2;
const picture = new PNG({ width: CELLS, height: CELLS, colorType: 2 });
// Steps of 4 can't be seen, and make a much smaller file
const saved = (value: number) => Math.min(255, Math.round((value * DENSITY_SCALE) / 4) * 4);
for (let i = 0; i < CELLS * CELLS; i++) picture.data.set([saved(wide[i]), saved(fine[i]), wide[i] < LEAST ? 0 : Math.min(255, spots[i] * SPOT_SCALE), 255], i * 4);
const file = PNG.sync.write(picture, { colorType: 2, deflateLevel: 9 });
await writeFile(OUTPUT, file);
console.log(`Saved the lights of ${tiles} map tiles to ${OUTPUT} (${Math.round(file.length / 1024)} KB)`);
