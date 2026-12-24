/** A picture of the map, one pixel per block, as RGBA. */
export interface WorldPicture {
    width: number;
    height: number;
    data: Uint8Array;
}

/**
 * Edges that run straight for this many blocks. In nature they hardly do: up to `shortest` it happens by chance, and
 * from `sure` on somebody built it. Even longer ones are where the map ends.
 */
const STRAIGHT = { shortest: 7, sure: 13, longest: 140 };
/** How different two blocks have to be for an edge: in brightness, as a share of it, or in colour. */
const EDGE = { light: 0.25, hue: 0.06 };
/** How much each clue says. Together, a town has about 5 or more, and the wild hardly ever has over 3. */
const WEIGHTS = { lines: 1.8, mixture: 1.6 };
/** A cell with more of one clue than this is as built as it gets. */
const FULL_CELL = 12;

/**
 * Some towns have few straight lines, but crowded streets have many materials close together. Greens are left out, because leaves come in many of them, and
 * there has to be some grey stone, which mesas and cherry groves don't have.
 */
const MIXTURE = { step: 0.07, fewestPixels: 3, fewestGrey: 6, usual: 2, each: 4 };

/** How built up each cell of `cell` blocks is: by its straight lines and its mixture of materials. */
export function findBuilt({ width, height, data }: WorldPicture, cell: number): Float32Array {
    const size = width * height;
    const [red, blue, light] = [new Float32Array(size), new Float32Array(size), new Float32Array(size)];
    const skipped = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
        const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
        const sum = r + g + b + 30;
        // The colour without its brightness
        red[i] = (r - g) / sum;
        blue[i] = (b - g) / sum;
        light[i] = 0.3 * r + 0.59 * g + 0.11 * b;
        const isWater = b > r * 1.6 && b > g * 1.15;
        // On a frozen sea, snow lies in squares that look like buildings
        const isIce = b > 200 && b > r * 1.25 && b > g * 1.08;
        if (isWater || isIce || a < 200) skipped[i] = 1;
    }
    const [columns, rows] = [Math.floor(width / cell), Math.floor(height / cell)];
    const built = new Float32Array(columns * rows);

    /** Adds the straight edges to their cells. `sideOf` says which side of an edge is which, or 0 without an edge. */
    function addLines(sideOf: (p: number, q: number) => number) {
        const lines = new Float32Array(columns * rows);
        const follow = (start: number, along: number, length: number, across: number) => {
            let from = 0;
            let side = 0;
            for (let i = 0; i <= length; i++) {
                const here = start + i * along;
                const next = i < length && !skipped[here] && !skipped[here + across] ? sideOf(here, here + across) : 0;
                // Around a tree the sides keep swapping, along a wall they stay the same
                if (next === side) continue;
                const long = i - from;
                if (side && long >= STRAIGHT.shortest && long <= STRAIGHT.longest) {
                    const sureness = Math.min(1, (long - STRAIGHT.shortest + 1) / (STRAIGHT.sure - STRAIGHT.shortest + 1));
                    for (let k = from; k < i; k++) {
                        const at = start + k * along;
                        const [column, row] = [Math.floor((at % width) / cell), Math.floor(at / width / cell)];
                        if (column < columns && row < rows) lines[row * columns + column] += sureness;
                    }
                }
                [from, side] = [i, next];
            }
        };
        for (let y = 0; y < height - 1; y++) follow(y * width, 1, width, width);
        for (let x = 0; x < width - 1; x++) follow(x, width, height, 1);
        lines.forEach((sum, i) => {
            built[i] += Math.min(FULL_CELL, sum) * WEIGHTS.lines;
        });
    }

    addLines((p, q) => {
        const change = (light[p] - light[q]) / ((light[p] + light[q]) / 2 + 20);
        return Math.abs(change) > EDGE.light ? Math.sign(change) : 0;
    });
    addLines((p, q) => {
        const [reds, blues] = [red[p] - red[q], blue[p] - blue[q]];
        if (Math.abs(reds) + Math.abs(blues) <= EDGE.hue) return 0;
        return Math.abs(reds) > Math.abs(blues) ? Math.sign(reds) : 2 * Math.sign(blues);
    });

    for (let i = 0; i < built.length; i++) {
        const [left, top] = [(i % columns) * cell, Math.floor(i / columns) * cell];
        const materials = new Map<string, number>();
        let grey = 0;
        for (let y = top; y < top + cell; y++) {
            for (let x = left; x < left + cell; x++) {
                const p = y * width + x;
                const isGreen = red[p] < -0.03 && blue[p] < -0.05;
                if (skipped[p] || isGreen) continue;
                if (Math.abs(red[p]) < 0.035 && Math.abs(blue[p]) < 0.045) grey++;
                const material = `${Math.round(red[p] / MIXTURE.step)},${Math.round(blue[p] / MIXTURE.step)}`;
                materials.set(material, (materials.get(material) ?? 0) + 1);
            }
        }
        if (grey < MIXTURE.fewestGrey) continue;
        const count = [...materials.values()].filter((pixels) => pixels >= MIXTURE.fewestPixels).length;
        built[i] += Math.min(FULL_CELL, Math.max(0, count - MIXTURE.usual) * MIXTURE.each) * WEIGHTS.mixture;
    }
    return built;
}

/** Spreads the values of a square grid out over their neighbours, `spread` cells far. */
export function blur(grid: Float32Array, side: number, spread: number): Float32Array {
    const reach = Math.ceil(spread * 2.5);
    const weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / 2 / spread ** 2));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const pass = (from: Float32Array, stepX: number, stepY: number) =>
        from.map((_, i) => {
            const [x, y] = [i % side, Math.floor(i / side)];
            return (
                weights.reduce((sum, weight, k) => {
                    const [atX, atY] = [x + (k - reach) * stepX, y + (k - reach) * stepY];
                    return atX < 0 || atY < 0 || atX >= side || atY >= side ? sum : sum + from[atY * side + atX] * weight;
                }, 0) / total
            );
        });
    return pass(pass(grid, 1, 0), 0, 1);
}
