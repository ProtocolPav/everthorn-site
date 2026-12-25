/** The road beside the Guidelines page, planned in whole pixels of pixel art. */

/** How wide the picture is. The road winds inside it, and the turn-offs lead to its right edge. */
export const ROAD_COLUMNS = 14;
/** How wide the road itself is. */
export const ROAD_WIDTH = 5;
const HALF_ROAD = (ROAD_WIDTH - 1) / 2;
/** How far the middle of the road strays from its straight line. */
const SWAY = 2;
const STRAIGHT_LINE = 5;

export interface RoadTile {
    x: number;
    y: number;
    /** 0 to 1, for picking one of the ground's colours. */
    shade: number;
    kind: "road" | "grass";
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

/** A winding road that many rows long, with a turn-off to the right at each stop. */
export function planRoad(rows: number, stops: readonly number[]): RoadPlan {
    const centers = Array.from({ length: rows }, (_, y) => Math.round(STRAIGHT_LINE + SWAY * Math.sin(y / 7) * Math.cos(y / 19)));
    const tiles: RoadTile[] = [];

    centers.forEach((center, y) => {
        const isStop = stops.includes(y) || stops.includes(y - 1);
        const right = isStop ? ROAD_COLUMNS - 1 : center + HALF_ROAD;
        for (let x = center - HALF_ROAD; x <= right; x++) tiles.push({ x, y, shade: noise(x, y), kind: "road" });

        // A tuft here and there on the verge
        if (noise(y, 3) > 0.7) tiles.push({ x: center - HALF_ROAD - 1, y, shade: noise(y, 5), kind: "grass" });
        if (!isStop && noise(y, 9) > 0.7) tiles.push({ x: right + 1, y, shade: noise(y, 11), kind: "grass" });
    });

    return { tiles, centers };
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
