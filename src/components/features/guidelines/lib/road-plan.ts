/** The road beside the Guidelines page, planned in whole pixels of pixel art. */

/** How wide the picture is. The road winds inside it, and the turn-offs lead to its right edge. */
export const ROAD_COLUMNS = 15;
/** How wide the road itself is. */
export const ROAD_WIDTH = 5;
const HALF_ROAD = (ROAD_WIDTH - 1) / 2;
/** How far the middle of the road strays from its straight line. */
const SWAY = 2;
const STRAIGHT_LINE = 6;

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

/** A winding road that many rows long, with grass along it and a turn-off to the right at each stop. */
export function planRoad(rows: number, stops: readonly number[]): RoadPlan {
    const centers = Array.from({ length: rows }, (_, y) => Math.round(STRAIGHT_LINE + SWAY * Math.sin(y / 9 + 0.6)));
    const tiles = new Map<string, RoadTile>();
    const isInside = (x: number, y: number) => x >= 0 && x < ROAD_COLUMNS && y >= 0 && y < rows;
    const isRoad = (x: number, y: number) => tiles.get(`${x},${y}`)?.kind === "road";
    const put = (x: number, y: number, kind: RoadTile["kind"], tone: RoadTile["tone"]) => {
        if (isInside(x, y)) tiles.set(`${x},${y}`, { x, y, kind, tone });
    };
    const pave = (y: number, right: number) => {
        for (let x = centers[y] - HALF_ROAD; x <= right; x++) put(x, y, "road", "base");
    };

    centers.forEach((center, y) => pave(y, center + HALF_ROAD));
    for (const stop of stops) {
        for (const y of [stop, stop + 1]) pave(y, ROAD_COLUMNS - 1);
        // One pixel more above and below, so the corners are round
        const corner = Math.max(...centers.slice(Math.max(stop - 1, 0), stop + 3)) + HALF_ROAD + 1;
        for (const y of [stop - 1, stop + 2]) if (y >= 0 && y < rows) pave(y, corner);
    }

    // Worn and darker patches, a few pixels wide each: single pixels would look like noise
    for (let y = 1; y < rows; y += 3) {
        const tone = noise(y, 2) > 0.45 ? "light" : "dark";
        const from = centers[y] - 1 + Math.floor(noise(y, 7) * 2);
        for (let x = from; x < from + 2; x++) put(x, y, "road", tone);
        if (noise(y, 4) > 0.5 && isRoad(from + 1, y + 1)) put(from + 1, y + 1, "road", tone);
    }

    // The road is darker along its edges, and grass grows right up to it
    for (const { x, y } of [...tiles.values()]) {
        const verge = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([nx, ny]) => isInside(nx, ny) && !isRoad(nx, ny));
        if (verge.length > 0) put(x, y, "road", "dark");
        for (const [nx, ny] of verge) put(nx, ny, "grass", noise(nx >> 1, ny >> 1) > 0.35 ? "light" : "dark");
    }
    // A wider clump now and then, taking turns between the two sides
    for (let y = 5; y < rows - 2; y += 7) {
        const side = y % 2 === 0 ? 1 : -1;
        for (const row of [y, y + 1]) {
            const x = centers[row] + side * (HALF_ROAD + 2);
            if (!tiles.has(`${x},${row}`) && tiles.has(`${x - side},${row}`)) put(x, row, "grass", "light");
        }
    }

    return { tiles: [...tiles.values()], centers };
}

/** How tall the picture of the short road is. */
export const TRAIL_ROWS = 5;

/** The same road in one straight line from left to right, with a turn-off upwards at each stop. */
export function planTrail(columns: number, stops: readonly number[]): RoadTile[] {
    const tiles: RoadTile[] = [];
    for (let x = 0; x < columns; x++) {
        const isStop = stops.includes(x) || stops.includes(x - 1);
        // The verge, with a taller clump now and then
        if (isStop) tiles.push({ x, y: 0, kind: "road", tone: "dark" }, { x, y: 1, kind: "road", tone: "dark" });
        else {
            const isClump = x % 9 < 2 && !stops.includes(x + 1) && !stops.includes(x - 2);
            if (isClump) tiles.push({ x, y: 0, kind: "grass", tone: "light" });
            tiles.push({ x, y: 1, kind: "grass", tone: noise(x >> 1, 1) > 0.35 ? "light" : "dark" });
        }
        const patch = Math.floor(x / 3);
        const tone = noise(patch, 2) > 0.7 ? "light" : noise(patch, 2) < 0.3 ? "dark" : "base";
        const patchRow = noise(patch, 7) > 0.5 ? 3 : 4;
        tiles.push({ x, y: 2, kind: "road", tone: isStop ? "base" : "dark" });
        for (const y of [3, 4]) tiles.push({ x, y, kind: "road", tone: y === patchRow && x % 3 < 2 ? tone : "base" });
    }
    return tiles;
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
