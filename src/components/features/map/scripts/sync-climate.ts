/**
 * Looks at the overworld map to see where it's snowy, dry or water, so rain and snow fall in the right places. Saves
 * that as a picture.
 *
 * Biomes hardly ever change, but new land gets explored, so every production build runs this (see the Dockerfile). To
 * update the saved picture, run `bun run sync:climate`. It only reads the site's public map tiles, and writes nothing
 * when that fails.
 */
import { writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

import { CLIMATE_CELL, CLIMATE_CELLS, CLIMATE_SIDE } from "../lib/climate.ts";
import { findClimate } from "./find-climate.ts";

const TILES = "https://everthorn.net/api/geode/maps/overworld";
/** Four blocks per pixel. */
const ZOOM = 4;
const BLOCKS_PER_PIXEL = 4;
const TILE = 256;
const TIMEOUT_MS = 20_000;
/** With fewer than this, something is wrong with the map. */
const FEWEST_TILES = 20;
const OUTPUT = "public/map/climate.png";

const side = CLIMATE_SIDE / BLOCKS_PER_PIXEL;
const perSide = side / TILE;
const world = { width: side, height: side, data: new Uint8Array(side * side * 4) };

async function addTile(column: number, row: number): Promise<boolean> {
    const address = `${ZOOM}/${column - perSide / 2}/${row - perSide / 2}`;
    const response = await fetch(`${TILES}/${address}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    // Outside the rendered world there is no tile
    if (response.status === 404) return false;
    if (!response.ok) throw new Error(`Tile ${address} failed with ${response.status}`);
    const tile = PNG.sync.read(Buffer.from(await response.arrayBuffer()));
    for (let line = 0; line < TILE; line++) {
        world.data.set(tile.data.subarray(line * TILE * 4, (line + 1) * TILE * 4), ((row * TILE + line) * side + column * TILE) * 4);
    }
    return true;
}

let tiles = 0;
for (let row = 0; row < perSide; row++) {
    const found = await Promise.all(Array.from({ length: perSide }, (_, column) => addTile(column, row)));
    tiles += found.filter(Boolean).length;
}
if (tiles < FEWEST_TILES) throw new Error(`Only found ${tiles} map tiles`);

const { cold, dry, water, blossom } = findClimate(world, CLIMATE_CELL / BLOCKS_PER_PIXEL);
const picture = new PNG({ width: CLIMATE_CELLS, height: CLIMATE_CELLS, colorType: 6 });
// Large steps can't be seen, and make a much smaller file
const saved = (value: number) => Math.round(value * 15) * 17;
for (let i = 0; i < CLIMATE_CELLS ** 2; i++) picture.data.set([saved(cold[i]), saved(dry[i]), saved(water[i]), 255 - saved(blossom[i]) / 2], i * 4);
const file = PNG.sync.write(picture, { colorType: 6, deflateLevel: 9 });
await writeFile(OUTPUT, file);
console.log(`Saved the climate of ${tiles} map tiles to ${OUTPUT} (${Math.round(file.length / 1024)} KB)`);
