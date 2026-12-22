import { dimensionLabel } from "@/lib/dimensions.ts";

/** Something that happened on a block. */
export interface MapMark {
    id: string;
    coordinates: number[];
    dimension: string;
    tone: "grey" | "red" | "violet";
}

/** One square on the map, for everything that happened at the same X and Z. */
export interface MarkedBlock {
    x: number;
    z: number;
    tone: MapMark["tone"];
    ids: string[];
}

/** From where a click counts, in px. */
const REACH_PX = 10;

/** What stands out wins on a shared block. */
const RANK: Record<MapMark["tone"], number> = { grey: 0, violet: 1, red: 2 };

export function markedBlocks(marks: MapMark[], dimension: string | undefined): MarkedBlock[] {
    const blocks = new Map<string, MarkedBlock>();
    for (const { id, coordinates, dimension: where, tone } of marks) {
        if (where !== dimension) continue;
        const [x, , z] = coordinates;
        const key = `${x},${z}`;
        const block = blocks.get(key);
        if (!block) {
            blocks.set(key, { x, z, tone, ids: [id] });
            continue;
        }
        block.ids.push(id);
        if (RANK[tone] > RANK[block.tone]) block.tone = tone;
    }
    return [...blocks.values()];
}

/** Everything around a click, because squares overlap when you're zoomed out. In the order of `marks`. */
export function marksAt(marks: MapMark[], dimension: string | undefined, [x, z]: number[], resolution: number): string[] {
    return marks
        .filter(
            ({ coordinates, dimension: where }) =>
                where === dimension && Math.hypot(coordinates[0] + 0.5 - x, coordinates[2] + 0.5 - z) / resolution <= REACH_PX,
        )
        .map(({ id }) => id);
}

/** How many there are in the dimensions that aren't shown. */
export function marksElsewhere(marks: MapMark[], shown: string | undefined): { dimension: string; label: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const { dimension } of marks) if (dimension !== shown) counts.set(dimension, (counts.get(dimension) ?? 0) + 1);
    return [...counts].map(([dimension, count]) => ({ dimension, label: dimensionLabel(dimension), count }));
}
