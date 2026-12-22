/** A pin's place in the scene. */
export interface ParchmentSpot {
    /** The middle of the pin and its name together. */
    x: number;
    y: number;
    /** How wide its name is. */
    nameWidth: number;
}

/** How wildly the coastlines wander. At 0 they run straight down the middle between two pins. */
const WILDNESS = 1.5;
/** How sharply one area gives way to the next, in pixels. */
const SOFTNESS = 5;
/** How far the colour has to travel from a pin to fill its area, in pixels. */
const REACH = 45;

function hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

/** A rectangle of the scene, in blocks of a few pixels. */
interface Grid {
    columns: number;
    rows: number;
    /** How many pixels wide and high a block is. */
    block: number;
}

/** Large sweeps with smaller and smaller ones on top, like a real coast. Sizes in pixels. */
const SWEEPS = [
    { size: 34, strength: 0.6 },
    { size: 14, strength: 0.3 },
    { size: 5, strength: 0.18 },
];

const ease = (t: number) => t * t * (3 - 2 * t);

/** Adds smooth noise to every block. The same spot always gets the same noise, so the coastlines hold still. */
function addNoise(coast: Float32Array, { columns, rows, block }: Grid, offset: number[], size: number, strength: number) {
    const [offsetX, offsetY] = offset;
    const firstX = Math.floor(offsetX / size);
    const firstY = Math.floor(offsetY / size);
    // The noise is random at these points and smooth in between. There are far fewer of them than blocks
    const across = Math.floor((offsetX + columns * block) / size) - firstX + 2;
    const down = Math.floor((offsetY + rows * block) / size) - firstY + 2;
    const points = Float64Array.from({ length: across * down }, (_, i) => hash(firstX + (i % across), firstY + Math.floor(i / across)));

    for (let row = 0; row < rows; row++) {
        const y = (offsetY + row * block) / size - firstY;
        const v = ease(y - Math.floor(y));
        const above = Math.floor(y) * across;
        for (let column = 0; column < columns; column++) {
            const x = (offsetX + column * block) / size - firstX;
            const left = Math.floor(x);
            const u = ease(x - left);
            const top = points[above + left] * (1 - u) + points[above + left + 1] * u;
            const bottom = points[above + across + left] * (1 - u) + points[above + across + left + 1] * u;
            coast[row * columns + column] += strength * ((top * (1 - v) + bottom * v) * 2 - 1);
        }
    }
}

/**
 * How hard it is for a pin's area to reach each block: bays where it's high, headlands where it's low.
 * Every pin has its own.
 */
function roughness(grid: Grid, pin: number) {
    const coast = new Float32Array(grid.columns * grid.rows);
    for (const { size, strength } of SWEEPS) addNoise(coast, grid, [pin * 1000, pin * 700], size, strength);
    return coast.map((amount) => Math.exp(WILDNESS * amount));
}

/** How far a point is outside a box, 0 when it's inside. */
function outside(x: number, y: number, halfWidth: number, top: number, bottom: number) {
    const across = Math.max(Math.abs(x) - halfWidth, 0);
    const along = Math.max(top - y, y - bottom, 0);
    return Math.sqrt(across * across + along * along);
}

/** One pin's hold on every block. */
class PinArea {
    private readonly rough: Float32Array;
    private readonly toPin: Float32Array;
    private readonly toName: Float32Array;
    private hidden = NaN;
    readonly distance: Float32Array;
    readonly weight: Float32Array;

    constructor(grid: Grid, spot: ParchmentSpot, pin: number) {
        const blocks = grid.columns * grid.rows;
        this.rough = roughness(grid, pin);
        this.toPin = new Float32Array(blocks);
        this.toName = new Float32Array(blocks);
        this.distance = new Float32Array(blocks);
        this.weight = new Float32Array(blocks);
        for (let i = 0; i < blocks; i++) {
            const dx = (i % grid.columns) * grid.block - spot.x;
            const dy = Math.floor(i / grid.columns) * grid.block - spot.y;
            this.toPin[i] = outside(dx, dy, 19, -36, 10);
            this.toName[i] = outside(dx, dy, spot.nameWidth / 2 + 2, 12, 34);
        }
    }

    /** Most pins hold still while one is shown or hidden, so this only works when it has to. */
    update(hidden: number) {
        if (hidden === this.hidden) return;
        this.hidden = hidden;
        // A shown pin's name has a label of its own, so the paper may run underneath it
        const retreat = (1 - hidden) * 12;
        for (let i = 0; i < this.distance.length; i++) {
            const distance = Math.min(this.toPin[i], this.toName[i] + retreat) * this.rough[i];
            this.distance[i] = distance;
            this.weight[i] = Math.exp(-distance / SOFTNESS);
        }
    }
}

/**
 * Which blocks of the scene are parchment (above 0) and which are map (below 0). Values near 0 are the coast.
 * Areas grow from the pins and their names, so those always stay on their own ground, and flow into
 * each other where neighbours match. While a pin is being shown, its colour spreads outwards from it.
 *
 * Working out the coastlines happens once, here. The function it returns is quick enough for every frame of an
 * animation. It takes how hidden each pin is (0 to 1), and always returns the same array.
 */
export function createParchment(grid: Grid, spots: ParchmentSpot[]): (hidden: number[]) => Float32Array {
    const areas = spots.map((spot, pin) => new PinArea(grid, spot, pin));
    const amounts = new Float32Array(grid.columns * grid.rows);

    return (hidden) => {
        for (const [pin, area] of areas.entries()) area.update(hidden[pin]);
        for (let i = 0; i < amounts.length; i++) {
            let total = 0;
            let paper = 0;
            let nearest = Infinity;
            for (let pin = 0; pin < areas.length; pin++) {
                const { weight, distance } = areas[pin];
                total += weight[i];
                paper += weight[i] * hidden[pin];
                if (distance[i] < nearest) nearest = distance[i];
            }
            const share = total > 0 ? paper / total : 0;
            // Nothing at the start and end of a change; in between, what's close to the pin goes first
            const spread = 4 * share * (1 - share) * (Math.min(nearest / REACH, 1) - 0.5);
            amounts[i] = share - 0.5 + spread * 0.9;
        }
        return amounts;
    };
}
