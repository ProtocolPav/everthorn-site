/** A picture of the map, one pixel per block, as RGBA. */
export interface WorldPicture {
    width: number;
    height: number;
    data: Uint8Array;
}

/** Shorter than this is a tree, longer is a tile's edge. In blocks. */
const LONGEST = 90;
/** Where one material meets another. Hills don't have those: their lines are only a darker shade of the same colour. */
const MATERIALS = { different: 0.12, same: 0.072, shortest: 5 };
/** A step between two flat surfaces of the same colour, like a dark roof over dark paving. */
const STEPS = { different: 14, flat: 5, flatHue: 0.03, same: 7, sameHue: 0.04, shortest: 6 };
/** A cell with more wall than this is as built as it gets. */
const FULL_CELL = 12;

/**
 * Crowded streets have many materials close together. Greens are left out, because leaves come in many of them, and
 * there has to be some grey stone, which mesas and cherry groves don't have.
 */
const MIXTURE = { step: 0.07, fewestPixels: 3, fewestGrey: 6, usual: 2, weight: 4 };

/** How built up each cell of `cell` blocks is, from 0 to 36: by its walls and its mixture of materials. */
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
        if (isWater || a < 200) skipped[i] = 1;
    }
    const hue = (p: number, q: number) => Math.abs(red[p] - red[q]) + Math.abs(blue[p] - blue[q]);
    const shade = (p: number, q: number) => Math.abs(light[p] - light[q]);

    /** Straight lines along which each pixel differs from the one `across` from it, and both sides stay the same. */
    function linesOf(isEdge: (p: number, q: number, across: number) => boolean, isSame: (p: number, q: number) => boolean, shortest: number) {
        const lines = new Uint8Array(size);
        const follow = (start: number, along: number, length: number, across: number) => {
            let from = 0;
            let onLine = false;
            for (let i = 0; i <= length; i++) {
                const here = start + i * along;
                const first = start + from * along;
                const edge = i < length && !skipped[here] && !skipped[here + across] && isEdge(here, here + across, across);
                const continues = edge && onLine && isSame(here, first) && isSame(here + across, first + across);
                if (onLine && !continues && i - from >= shortest && i - from <= LONGEST) {
                    for (let k = from; k < i; k++) lines[start + k * along] = 1;
                }
                if (edge && !continues) from = i;
                onLine = edge;
            }
        };
        for (let y = 1; y < height - 2; y++) follow(y * width, 1, width, width);
        for (let x = 1; x < width - 2; x++) follow(x, width, height, 1);
        return lines;
    }

    const all = [
        linesOf((p, q) => hue(p, q) > MATERIALS.different, (p, q) => hue(p, q) <= MATERIALS.same, MATERIALS.shortest),
        linesOf(
            (p, q, across) =>
                shade(p, q) > STEPS.different &&
                // Both sides carry on for another block, unlike the thin lines on a hill
                shade(p, p - across) < STEPS.flat &&
                shade(q, q + across) < STEPS.flat &&
                hue(p, p - across) < STEPS.flatHue &&
                hue(q, q + across) < STEPS.flatHue,
            (p, q) => shade(p, q) < STEPS.same && hue(p, q) < STEPS.sameHue,
            STEPS.shortest,
        ),
    ];

    const [columns, rows] = [Math.floor(width / cell), Math.floor(height / cell)];
    const built = new Float32Array(columns * rows);
    for (const lines of all) {
        const counts = new Uint16Array(columns * rows);
        for (let y = 0; y < rows * cell; y++) {
            for (let x = 0; x < columns * cell; x++) if (lines[y * width + x]) counts[Math.floor(y / cell) * columns + Math.floor(x / cell)]++;
        }
        counts.forEach((count, i) => {
            built[i] += Math.min(FULL_CELL, count);
        });
    }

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
        built[i] += Math.min(FULL_CELL, Math.max(0, count - MIXTURE.usual) * MIXTURE.weight);
    }
    return built;
}

/** Brighter than this is a path or a square, and more uneven than this is a roof's edge, a flower or a fence. */
const OPEN = { darkest: 70, roughest: 16 };

/**
 * The block of each cell where a lamp would stand, counted in rows: the calmest, brightest open ground, like a path or
 * a square. A cell without any gets `none`.
 */
export function findLampSpots({ width, height, data }: WorldPicture, cell: number, none: number): Uint8Array {
    const lightAt = (x: number, y: number) => {
        const p = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4;
        return 0.3 * data[p] + 0.59 * data[p + 1] + 0.11 * data[p + 2];
    };
    const [columns, rows] = [Math.floor(width / cell), Math.floor(height / cell)];
    return Uint8Array.from({ length: columns * rows }, (_, i) => {
        const [left, top] = [(i % columns) * cell, Math.floor(i / columns) * cell];
        let [best, most] = [none, -Infinity];
        for (let spot = 0; spot < cell * cell; spot++) {
            const [x, y] = [left + (spot % cell), top + Math.floor(spot / cell)];
            const p = (y * width + x) * 4;
            const [r, g, b] = [data[p], data[p + 1], data[p + 2]];
            // Not on leaves, water, flowers or red roofs
            if (g > r * 1.08 || b > r * 1.3 || r > g * 1.45 || b > g * 1.15) continue;
            const around = Array.from({ length: 9 }, (_, k) => lightAt(x + (k % 3) - 1, y + Math.floor(k / 3) - 1));
            const light = around.reduce((sum, value) => sum + value, 0) / 9;
            const roughness = Math.sqrt(around.reduce((sum, value) => sum + (value - light) ** 2, 0) / 9);
            if (light < OPEN.darkest || roughness > OPEN.roughest) continue;
            const score = light - roughness * 4;
            if (score > most) [best, most] = [spot, score];
        }
        return best;
    });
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
