/** The road beside the Guidelines page, planned in blocks, as seen from above. */

/** How many blocks wide the strip of land is. The road winds inside it, and the turn-offs lead to its right edge. */
export const LAND_WIDTH = 5;
/** How many blocks wide the road itself is. */
export const ROAD_WIDTH = 2;

export type Plant = "poppy" | "dandelion" | "grass";

export interface Block {
    x: number;
    y: number;
    kind: "road" | "grass";
    /** What grows on it, if anything. */
    plant?: Plant;
}

interface RoadPlan {
    blocks: Block[];
    /** The road's left block in each row, from the top. */
    lefts: number[];
}

/** The same "random" number for the same spot every time, so the road never changes between visits. */
function noise(x: number, y: number): number {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
}

function plantAt(x: number, y: number): Plant | undefined {
    const chance = noise(x + 11, y + 5);
    if (chance > 0.94) return "poppy";
    if (chance > 0.88) return "dandelion";
    return chance > 0.7 ? "grass" : undefined;
}

/** A winding road that many rows long, through a strip of grass, with a turn-off to the right at each stop. */
export function planRoad(rows: number, stops: readonly number[]): RoadPlan {
    // It moves over one block at a time, and never right at a turn-off
    const lefts: number[] = [];
    for (let y = 0; y < rows; y++) {
        const previous = lefts[y - 1] ?? 1;
        const isNearStop = stops.includes(y) || stops.includes(y - 1);
        lefts.push(isNearStop ? previous : Math.sin(y / 3.1) + Math.sin(y / 7.3) > 0 ? 2 : 1);
    }

    const blocks: Block[] = [];
    lefts.forEach((left, y) => {
        const from = Math.min(left, lefts[y - 1] ?? left);
        const to = stops.includes(y) ? LAND_WIDTH - 1 : Math.max(left, lefts[y - 1] ?? left) + ROAD_WIDTH - 1;
        for (let x = 0; x < LAND_WIDTH; x++) {
            if (x >= from && x <= to) {
                blocks.push({ x, y, kind: "road" });
                continue;
            }
            // The coast: a few blocks are missing along both edges
            const isEdge = x === 0 || x === LAND_WIDTH - 1;
            if (isEdge && noise(x, Math.floor(y / 2)) > 0.72) continue;
            blocks.push({ x, y, kind: "grass", plant: plantAt(x, y) });
        }
    });

    return { blocks, lefts };
}

/**
 * How far along the chapters the reader is: 2.5 is halfway through the third. `tops` are the tops of the
 * chapters and `end` the bottom of the last one, both measured from the line the reader is at.
 */
export function readingPosition(tops: readonly number[], end: number): number {
    if (tops.length === 0 || tops[0] > 0) return 0;
    if (end <= 0) return tops.length;
    const chapter = tops.filter((top) => top <= 0).length - 1;
    const next = tops[chapter + 1] ?? end;
    return chapter + -tops[chapter] / (next - tops[chapter]);
}

/** Where a reading position is on the road: between the stops, and past the last one on the way to the end. */
export function positionOnRoad(position: number, stops: readonly number[], end: number): number {
    const marks = [...stops, end];
    const from = Math.min(Math.floor(position), marks.length - 1);
    const to = Math.min(from + 1, marks.length - 1);
    return marks[from] + (marks[to] - marks[from]) * (position - from);
}
