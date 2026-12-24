import { CELL, CELLS, WORLD_START, gatherColours, gatherLight, type Density, type Tones } from "@/components/features/map/lib/light-map.ts";

/** What's drawn, in blocks. */
export interface LightView {
    left: number;
    top: number;
    /** Blocks for each px: 1 up close, and `COARSE` or more from afar. */
    step: number;
}

/** Light comes in this many steps, like the light levels of the game. Its 15 are too fine to be seen from this far up. */
const LEVELS = 6;
/** The colour of lit ground: a deep orange where the light ends, and paler in the middle of a town. */
const COLOURS = { edge: [255, 134, 62], middle: [255, 214, 152] };
/** How much of the night the brightest light takes away. */
const STRENGTH = 1;

/** From afar one picture has the light of the whole world, with a px for this many blocks. */
export const COARSE = 4;
/** Up close every block has its own px. Those pictures are this many blocks wide, and only made where someone looks. */
const PIECE = 256;
const MOST_PIECES = 48;

/** The colour of each level, ready to be written as one number (its bytes are red, green, blue, opacity). */
const PALETTE = Uint32Array.from({ length: LEVELS + 1 }, (_, level) => {
    const share = level / LEVELS;
    const [red, green, blue] = COLOURS.edge.map((part, i) => Math.round(part + (COLOURS.middle[i] - part) * share));
    return ((Math.round(share ** 0.6 * STRENGTH * 255) << 24) | (blue << 16) | (green << 8) | red) >>> 0;
});

/** The light of all towns of the Overworld. Everything is drawn ahead, so a frame only has to copy a picture or a few. */
export class NightLights {
    /** How brightly each cell is lit, 0 to 1. */
    readonly light: Float32Array;
    /** Only in a season with coloured lights. */
    private readonly colours: Uint8Array | null;
    private world?: HTMLCanvasElement;
    /** By place. The ones used last are at the end. */
    private readonly pieces = new Map<string, HTMLCanvasElement>();

    constructor(density: Density | null, builds: number[][], tones?: Tones) {
        this.light = gatherLight(density, builds);
        this.colours = tones ? gatherColours(density, builds, tones) : null;
    }

    draw(ground: CanvasRenderingContext2D, { left, top, step }: LightView, lights: number) {
        const { width, height } = ground.canvas;
        ground.globalAlpha = lights;
        if (step >= COARSE) {
            this.world ??= this.paint(WORLD_START, WORLD_START, CELLS * CELL, COARSE);
            const side = (CELLS * CELL) / step;
            ground.imageSmoothingEnabled = step > COARSE;
            ground.drawImage(this.world, (WORLD_START - left) / step, (WORLD_START - top) / step, side, side);
        } else {
            for (let z = Math.floor(top / PIECE) * PIECE; z < top + height; z += PIECE) {
                for (let x = Math.floor(left / PIECE) * PIECE; x < left + width; x += PIECE) {
                    ground.drawImage(this.pieceAt(x, z), x - left, z - top);
                }
            }
        }
        ground.globalAlpha = 1;
    }

    private pieceAt(x: number, z: number) {
        const key = `${x} ${z}`;
        const piece = this.pieces.get(key) ?? this.paint(x, z, PIECE, 1);
        this.pieces.delete(key);
        this.pieces.set(key, piece);
        const [oldest] = this.pieces.keys();
        if (this.pieces.size > MOST_PIECES) this.pieces.delete(oldest);
        return piece;
    }

    /** A square of the world with a px for every `step` blocks. */
    private paint(left: number, top: number, blocks: number, step: number): HTMLCanvasElement {
        const side = blocks / step;
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [side, side];
        const context = canvas.getContext("2d");
        if (!context) return canvas;
        const image = context.createImageData(side, side);
        const pixels = new Uint32Array(image.data.buffer);
        const at = (column: number, row: number) =>
            column < 0 || row < 0 || column >= CELLS || row >= CELLS ? 0 : this.light[row * CELLS + column];
        const perCell = CELL / step;
        // From the middle of one cell to the middle of the next, the light changes evenly
        const [firstColumn, firstRow] = [left, top].map((edge) => (edge - WORLD_START) / CELL - 1);
        for (let r = 0; r <= side / perCell; r++) {
            for (let c = 0; c <= side / perCell; c++) {
                const [column, row] = [firstColumn + c, firstRow + r];
                const corners = [at(column, row), at(column + 1, row), at(column, row + 1), at(column + 1, row + 1)];
                // Most of the world is dark
                if (Math.max(...corners) * LEVELS < 0.5) continue;
                const [a, b, below, belowB] = corners;
                for (let i = 0; i < perCell * perCell; i++) {
                    const [u, v] = [((i % perCell) + 0.5) / perCell, (Math.floor(i / perCell) + 0.5) / perCell];
                    const x = (c - 0.5) * perCell + (i % perCell);
                    const y = (r - 0.5) * perCell + Math.floor(i / perCell);
                    if (x < 0 || y < 0 || x >= side || y >= side) continue;
                    const light = (a * (1 - u) + b * u) * (1 - v) + (below * (1 - u) + belowB * u) * v;
                    const level = Math.round(light * LEVELS);
                    pixels[y * side + x] = PALETTE[level];
                    if (!this.colours || level === 0) continue;
                    // The colour of each corner counts as much as its light
                    const parts = [a * (1 - u) * (1 - v), b * u * (1 - v), below * (1 - u) * v, belowB * u * v];
                    const cells = [row * CELLS + column, row * CELLS + column + 1, (row + 1) * CELLS + column, (row + 1) * CELLS + column + 1];
                    const bytes = (y * side + x) * 4;
                    for (let part = 0; part < 3; part++) {
                        const sum = parts.reduce((all, share, corner) => all + (share > 0 ? share * this.colours![cells[corner] * 3 + part] : 0), 0);
                        // Only a little paler in the middle of a town, or the colours would be lost
                        image.data[bytes + part] = sum / light + (255 - sum / light) * (level / LEVELS) * 0.12;
                    }
                }
            }
        }
        context.putImageData(image, 0, 0);
        return canvas;
    }
}
