import { blockId, TOWN_BLOCKS } from "@/components/features/landing-page/lib/town-blocks.ts";
import { inGrid, type Cell } from "@/components/features/landing-page/lib/town-grid.ts";

/** Blocks a visitor has placed, kept in their browser so they are still there next time. */
const STORAGE_KEY = "everthorn-town-blocks";
const MOST_KEPT = 300;

export type PlacedBlocks = Map<string, { cell: Cell; id: number; at: number }>;

export function placedKey(cell: Cell): string {
    return cell.join();
}

/** Reads `x,y,z,name` entries, skipping anything that is not a known block inside the town. */
export function parsePlacedBlocks(saved: string | null): PlacedBlocks {
    const placed: PlacedBlocks = new Map();
    if (!saved) return placed;
    for (const entry of saved.split(";").slice(0, MOST_KEPT)) {
        const [x, y, z, name] = entry.split(",");
        const cell = [Number(x), Number(y), Number(z)] as Cell;
        if (!cell.every(Number.isInteger) || !inGrid(...cell) || !TOWN_BLOCKS.some((block) => block.name === name)) continue;
        placed.set(placedKey(cell), { cell, id: blockId(name), at: 0 });
    }
    return placed;
}

export function formatPlacedBlocks(placed: PlacedBlocks): string {
    return [...placed.values()].slice(-MOST_KEPT).map(({ cell, id }) => `${cell.join()},${TOWN_BLOCKS[id].name}`).join(";");
}

export function loadPlacedBlocks(): PlacedBlocks {
    try {
        return parsePlacedBlocks(localStorage.getItem(STORAGE_KEY));
    } catch {
        return new Map();
    }
}

export function savePlacedBlocks(placed: PlacedBlocks) {
    try {
        localStorage.setItem(STORAGE_KEY, formatPlacedBlocks(placed));
    } catch {
        // Private windows can refuse storage; the blocks then last until the page closes.
    }
}
