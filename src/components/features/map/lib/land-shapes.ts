import { noise } from "@/components/features/map/lib/noise.ts";

type Spot = [number, number];

/** Large sweeps with smaller ones on top, like a coast. In blocks. */
const SWEEPS = [
    { size: 230, reach: 42 },
    { size: 85, reach: 18 },
    { size: 30, reach: 7 },
];
const STEP = 12;

/** Cuts off the corners of a line. It keeps its ends, unless it's closed. */
export function smooth(line: Spot[], closed = false): Spot[] {
    const next = closed ? [...line, line[0]] : line;
    const cut = next.slice(1).flatMap(([x, z], i): Spot[] => {
        const [fromX, fromZ] = next[i];
        return [
            [fromX * 0.75 + x * 0.25, fromZ * 0.75 + z * 0.25],
            [fromX * 0.25 + x * 0.75, fromZ * 0.25 + z * 0.75],
        ];
    });
    return closed ? cut : [line[0], ...cut, line[line.length - 1]];
}

/**
 * Turns a rough outline into a border that wanders like a coastline. The same spot always wanders the same way,
 * so neighbours that share a border still share it afterwards.
 */
export function wander(outline: Spot[]): Spot[] {
    const round = smooth(outline, true);
    return round.flatMap(([x, z], i): Spot[] => {
        const [toX, toZ] = round[(i + 1) % round.length];
        const steps = Math.max(1, Math.round(Math.hypot(toX - x, toZ - z) / STEP));
        return Array.from({ length: steps }, (_, step): Spot => {
            const at = [x + ((toX - x) * step) / steps, z + ((toZ - z) * step) / steps];
            const shift = (offset: number) =>
                SWEEPS.reduce((sum, { size, reach }) => sum + noise(at[0] / size + offset, at[1] / size + offset) * reach, 0);
            return [at[0] + shift(0), at[1] + shift(50)];
        });
    });
}

/** Where a line across an outline, at `z`, is inside it: pairs of `[from x, to x]`. */
function stretchesAt(outline: Spot[], z: number): [number, number][] {
    const crossings = outline
        .flatMap(([x, fromZ], i) => {
            const [toX, toZ] = outline[(i + 1) % outline.length];
            return fromZ > z === toZ > z ? [] : [x + ((z - fromZ) / (toZ - fromZ)) * (toX - x)];
        })
        .sort((a, b) => a - b);
    return Array.from({ length: Math.floor(crossings.length / 2) }, (_, i) => [crossings[i * 2], crossings[i * 2 + 1]]);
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

/** The best place for a name inside an outline: somewhere wide, away from pins, and not at the very edge. */
export function roomForName(outline: Spot[], letters: number, pins: number[][]): { x: number; z: number; width: number } {
    const zs = outline.map(([, z]) => z);
    const [top, bottom] = [Math.min(...zs), Math.max(...zs)];
    let best = { x: 0, z: 0, width: 0, score: 0 };
    for (let row = 1; row < ROWS; row++) {
        const z = top + ((bottom - top) * row) / ROWS;
        for (const [from, to] of stretchesAt(outline, z)) {
            for (const shift of SHIFTS) {
                const x = (from + to) / 2 + (to - from) * shift;
                let width = 2 * Math.min(x - from, to - x);
                const height = (width * NAME_FILLS * LETTER_HEIGHT) / letters;
                // The top and bottom of the letters have to fit too
                for (const edge of [z - height / 2, z + height / 2]) {
                    const stretch = stretchesAt(outline, edge).find(([left, right]) => left < x && x < right);
                    width = stretch ? Math.min(width, 2 * Math.min(x - stretch[0], stretch[1] - x)) : 0;
                }
                const covered = pins.filter(
                    ([pinX, pinZ]) =>
                        Math.abs(pinX - x) < (width * NAME_FILLS) / 2 + PIN_REACH && Math.abs(pinZ - z) < height / 2 + PIN_REACH,
                ).length;
                const score = (width * (1 - Math.abs(row / ROWS - 0.5) * 0.5)) / (1 + covered * 0.3);
                if (score > best.score) best = { x, z, width, score };
            }
        }
    }
    return { x: best.x, z: best.z, width: best.width };
}
