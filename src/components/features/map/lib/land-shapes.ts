import { noise } from "@/components/features/map/lib/noise.ts";

type Spot = [number, number];

/** How far a border may stray from the straight line between two corners, in blocks. 0 draws straight lines. */
export const BORDER_WANDER = 16;
/** Short sides stray less: at most this share of their length. */
const MOST_OF_SIDE = 0.12;
/** Bends, with smaller ones on top. Sizes in blocks. */
const BENDS = [
    { size: 60, share: 0.7 },
    { size: 22, share: 0.3 },
];
const STEP = 6;

/**
 * Lets the sides of an outline wander a little, like a border drawn by hand. It always goes through every corner. The
 * same side wanders the same way in both directions, so neighbours that share corners still share their border.
 */
export function wander(outline: Spot[], reach = BORDER_WANDER): Spot[] {
    return outline.flatMap(([x, z], i): Spot[] => {
        const [toX, toZ] = outline[(i + 1) % outline.length];
        const length = Math.hypot(toX - x, toZ - z);
        const most = Math.min(reach, length * MOST_OF_SIDE);
        if (most === 0) return [[x, z]];
        const [acrossX, acrossZ] = [(toZ - z) / length, (x - toX) / length];
        const steps = Math.max(1, Math.round(length / STEP));
        return Array.from({ length: steps }, (_, step): Spot => {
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
