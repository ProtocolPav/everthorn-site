/** The road beside the Guidelines page, planned in whole pixels of pixel art. */

/** How wide the picture is. The road winds inside it, and the turn-offs lead to its right edge. */
export const ROAD_COLUMNS = 16;
/** How wide the road itself is. Thin, so it doesn't pull the eye away from the text. */
export const ROAD_WIDTH = 3;
const HALF_ROAD = (ROAD_WIDTH - 1) / 2;
/** How far the middle of the road strays from its straight line. */
const SWAY = 2.4;
const STRAIGHT_LINE = 6;
/** How many rows apart the tufts of grass are. */
const TUFT_DISTANCE = 15;

export interface RoadTile {
    x: number;
    y: number;
    kind: "road" | "grass";
    tone: "light" | "base" | "dark";
}

interface RoadPlan {
    tiles: RoadTile[];
    /** The middle of the road in each row, from the top. */
    centers: number[];
}

/** The same "random" number for the same spot every time, so the road never changes between visits. */
function noise(x: number, y: number): number {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
}

/** A thin winding road that many rows long, with a tuft of grass here and there and a turn-off to the right at each stop. */
export function planRoad(rows: number, stops: readonly number[]): RoadPlan {
    const centers = Array.from({ length: rows }, (_, y) => Math.round(STRAIGHT_LINE + SWAY * Math.sin(y / 12 + 0.6)));
    const tiles: RoadTile[] = [];

    centers.forEach((center, y) => {
        // A small worn or darker patch every four rows
        const patch = Math.floor(y / 4);
        const patchX = center - HALF_ROAD + Math.floor(noise(patch, 7) * ROAD_WIDTH);
        const patchTone = noise(patch, 2) > 0.5 ? "light" : "dark";
        const right = stops.includes(y) ? ROAD_COLUMNS - 1 : center + HALF_ROAD;
        for (let x = center - HALF_ROAD; x <= right; x++) {
            tiles.push({ x, y, kind: "road", tone: x === patchX && y % 4 < 2 ? patchTone : "base" });
        }

        // Tufts take turns between the two sides, and keep off the turn-offs
        const tuft = Math.floor(y / TUFT_DISTANCE);
        const tuftRow = (y % TUFT_DISTANCE) - 6;
        if (tuftRow !== 0 && tuftRow !== 1) return;
        const side = tuft % 2 === 0 || stops.includes(y) ? -1 : 1;
        tiles.push({ x: center + side * (HALF_ROAD + 1), y, kind: "grass", tone: tuftRow === 0 ? "light" : "dark" });
    });

    return { tiles, centers };
}

/** The same road as a straight line of single pixels, from left to right. */
export function planTrail(columns: number): RoadTile[] {
    return Array.from({ length: columns }, (_, x) => {
        const patch = noise(Math.floor(x / 2), 3);
        return { x, y: 0, kind: "road", tone: patch > 0.7 ? "light" : patch < 0.3 ? "dark" : "base" };
    });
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
