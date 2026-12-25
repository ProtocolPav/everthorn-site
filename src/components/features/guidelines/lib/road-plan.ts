/** The road beside the Guidelines page, planned in whole pixels of pixel art. */

type Tone = "light" | "base" | "dark";

export interface RoadTile {
    x: number;
    y: number;
    kind: "road" | "grass";
    tone: Tone;
}

export interface RoadShape {
    /** Screen pixels per pixel of the road. */
    pixel: number;
    /** How wide the picture is. The road winds inside it, and the turn-offs lead to its right edge. */
    columns: number;
    /** How wide the road itself is. */
    width: number;
    /** How many rows a turn-off takes up. */
    turnOff: number;
    /** How many rows apart the tufts of grass are. */
    tuftDistance: number;
    /** Where the road's left edge is in a row. */
    leftAt: (y: number) => number;
    toneAt: (x: number, y: number, left: number) => Tone;
}

interface RoadPlan {
    tiles: RoadTile[];
    /** The middle of the road in each row, from the top. Halfway between two pixels when its width is even. */
    centers: number[];
}

/** The same "random" number for the same spot every time, so the road never changes between visits. */
function noise(x: number, y: number): number {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
}

/** Beside the text on wide screens. Its dirt is short strokes: single random pixels looked like noise. */
export const WIDE_ROAD: RoadShape = {
    pixel: 4,
    columns: 14,
    width: 4,
    turnOff: 2,
    tuftDistance: 9,
    leftAt: (y) => Math.round(4 + 2 * Math.sin(y / 7) * Math.cos(y / 19)),
    toneAt: (x, y) => {
        const stroke = y % 2 === 0 ? Math.floor((x + y) / 3) : Math.floor((x + ((y * 2) % 5)) / 2);
        const chance = noise(stroke, y);
        if (chance < 0.27) return "dark";
        return chance > 0.76 ? "light" : "base";
    },
};

/** In the list on phones, where it has to stay out of the way: a small patch every four rows, and little grass. */
export const THIN_ROAD: RoadShape = {
    pixel: 3,
    columns: 16,
    width: 3,
    turnOff: 1,
    tuftDistance: 15,
    leftAt: (y) => Math.round(5 + 2.4 * Math.sin(y / 12 + 0.6)),
    toneAt: (x, y, left) => {
        const patch = Math.floor(y / 4);
        if (y % 4 > 1 || x !== left + Math.floor(noise(patch, 7) * 3)) return "base";
        return noise(patch, 2) > 0.5 ? "light" : "dark";
    },
};

/** A winding road that many rows long, with a tuft of grass here and there and a turn-off to the right at each stop. */
export function planRoad(rows: number, stops: readonly number[], { columns, width, turnOff, tuftDistance, leftAt, toneAt }: RoadShape): RoadPlan {
    const lefts = Array.from({ length: rows }, (_, y) => leftAt(y));
    const tiles: RoadTile[] = [];

    lefts.forEach((left, y) => {
        const isStop = stops.some((stop) => y >= stop && y < stop + turnOff);
        const right = isStop ? columns - 1 : left + width - 1;
        for (let x = left; x <= right; x++) tiles.push({ x, y, kind: "road", tone: toneAt(x, y, left) });

        // Tufts take turns between the two sides, and keep off the turn-offs
        const tuftRow = (y % tuftDistance) - 6;
        if (tuftRow !== 0 && tuftRow !== 1) return;
        const isOnLeft = Math.floor(y / tuftDistance) % 2 === 0 || isStop;
        tiles.push({ x: isOnLeft ? left - 1 : left + width, y, kind: "grass", tone: tuftRow === 0 ? "light" : "dark" });
    });

    return { tiles, centers: lefts.map((left) => left + (width - 1) / 2) };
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
