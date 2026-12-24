import { noise } from "@/components/features/map/lib/noise.ts";
import { outlinesOf, sidesOf } from "@/components/features/map/lib/region-shape.ts";
import type { Corner, RegionPart } from "@/components/features/map/types";

/** Sides shorter than this, in blocks, stray less than they may. */
const SHORT_SIDE = 133;
/** Bends, with smaller ones on top. Sizes in blocks. */
const BENDS = [
    { size: 60, share: 0.7 },
    { size: 22, share: 0.3 },
];
const STEP = 6;

/**
 * Lets the sides of an outline wander a little, like a border drawn by hand. It always goes through every corner. The
 * same side wanders the same way in both directions, so neighbours that share corners still share their border.
 * `reachOf` is how far a side may stray, in blocks.
 */
export function wander(outline: Corner[], reachOf: (from: Corner, to: Corner) => number): Corner[] {
    return sidesOf(outline).flatMap(([from, to]): Corner[] => {
        const [[x, z], [toX, toZ]] = [from, to];
        const length = Math.hypot(toX - x, toZ - z);
        const most = reachOf(from, to) * Math.min(1, length / SHORT_SIDE);
        if (most === 0) return [[x, z]];
        const [acrossX, acrossZ] = [(toZ - z) / length, (x - toX) / length];
        const steps = Math.max(1, Math.round(length / STEP));
        return Array.from({ length: steps }, (_, step): Corner => {
            const along = step / steps;
            const at = [x + (toX - x) * along, z + (toZ - z) * along];
            const bend = (offset: number) =>
                BENDS.reduce((sum, { size, share }) => sum + noise(at[0] / size + offset, at[1] / size + offset) * share, 0);
            // Straight across the side, and back to nothing at both corners
            const stray = (bend(0) * acrossX + bend(50) * acrossZ) * Math.SQRT1_2 * most * Math.sqrt(Math.sin(Math.PI * along));
            return [at[0] + acrossX * stray, at[1] + acrossZ * stray];
        });
    });
}

type Stretch = [from: number, to: number];

/** The sides of each part, holes included. */
const allSides = (parts: RegionPart[]) => parts.map((part) => outlinesOf([part]).flatMap(sidesOf));

/** Where a line across some land, at `z`, is on it. It's asked thousands of times, so it leaves nothing to clean up. */
function stretchesAt(partSides: ReturnType<typeof allSides>, z: number): Stretch[] {
    const stretches: Stretch[] = [];
    for (const sides of partSides) {
        const crossings: number[] = [];
        for (const [[x, fromZ], [toX, toZ]] of sides) {
            if (fromZ > z !== toZ > z) crossings.push(x + ((z - fromZ) / (toZ - fromZ)) * (toX - x));
        }
        crossings.sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) stretches.push([crossings[i], crossings[i + 1]]);
    }
    return stretches;
}

function without(stretches: Stretch[], taken: Stretch[]): Stretch[] {
    return taken.reduce(
        (left, [start, end]) =>
            left.flatMap(([from, to]): Stretch[] =>
                end <= from || start >= to ? [[from, to]] : [[from, start] as Stretch, [end, to] as Stretch].filter(([a, b]) => b > a),
            ),
        stretches,
    );
}

const ROWS = 40;
/** How far from the middle of a stretch a name can move, as a share of it. */
const SHIFTS = [0, -0.1, 0.1, -0.2, 0.2, -0.3, 0.3];
/** How much of its room a name fills. */
export const NAME_FILLS = 0.7;
/** How high a name is for its width: letters are about 1.35 times as high as they're wide. */
const LETTER_HEIGHT = 1.35;
/** How far around a pin a name keeps away, in blocks. */
const PIN_REACH = 45;
/** How much worse a spot is for every pin on it. A little: a large name in the middle matters more. */
const PER_PIN = 0.02;
/** Other good spots have at least this share of the best one's room. */
const NEARLY_AS_WIDE = 0.6;

/** The middle of a name, and how wide it can be there. */
export interface NameRoom {
    x: number;
    z: number;
    width: number;
}

/**
 * Good places for a name on some land, best first: somewhere wide, not at the very edge, next to the regions inside it
 * (`inner`) instead of on them, and with few pins. They're well apart from each other.
 */
export function roomsForName(parts: RegionPart[], letters: number, pins: number[][], inner: RegionPart[] = [], most = 4): NameRoom[] {
    const zs = parts.flatMap(({ outline }) => outline.map(([, z]) => z));
    const [top, bottom] = [Math.min(...zs), Math.max(...zs)];
    const [land, taken] = [allSides(parts), allSides(inner)];
    // Whole blocks are close enough, and many spots ask for the same ones
    const known = new Map<number, Stretch[]>();
    const freeAt = (at: number) => {
        const z = Math.round(at);
        const free = known.get(z) ?? without(stretchesAt(land, z), stretchesAt(taken, z));
        known.set(z, free);
        return free;
    };
    const rooms: (NameRoom & { score: number })[] = [];
    for (let row = 1; row < ROWS; row++) {
        const z = top + ((bottom - top) * row) / ROWS;
        for (const [from, to] of freeAt(z)) {
            for (const shift of SHIFTS) {
                const x = (from + to) / 2 + (to - from) * shift;
                let width = 2 * Math.min(x - from, to - x);
                const height = (width * NAME_FILLS * LETTER_HEIGHT) / letters;
                // The top and bottom of the letters have to fit too
                for (const edge of [z - height / 2, z + height / 2]) {
                    const stretch = freeAt(edge).find(([left, right]) => left < x && x < right);
                    width = stretch ? Math.min(width, 2 * Math.min(x - stretch[0], stretch[1] - x)) : 0;
                }
                const covered = pins.filter(
                    ([pinX, pinZ]) =>
                        Math.abs(pinX - x) < (width * NAME_FILLS) / 2 + PIN_REACH && Math.abs(pinZ - z) < height / 2 + PIN_REACH,
                ).length;
                const score = (width * (1 - Math.abs(row / ROWS - 0.5) * 0.5)) / (1 + covered * PER_PIN);
                if (score > 0) rooms.push({ x, z, width, score });
            }
        }
    }
    rooms.sort((a, b) => b.score - a.score);
    // The regions inside it leave no room at all
    if (rooms.length === 0) return inner.length > 0 ? roomsForName(parts, letters, pins, [], most) : [];

    const { width: widest } = rooms[0];
    const picked: NameRoom[] = [];
    for (const { x, z, width } of rooms) {
        if (picked.length === most) break;
        const isApart = picked.every((other) => Math.abs(other.x - x) > widest * 0.5 || Math.abs(other.z - z) > widest * 0.25);
        if (isApart && (picked.length === 0 || width >= widest * NEARLY_AS_WIDE)) picked.push({ x, z, width });
    }
    return picked;
}
