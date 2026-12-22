import { TOWN_BLOCKS, type TownBlock } from "@/components/features/landing-page/lib/town-blocks.ts";
import { cellIndex, inGrid, type Cell, type TownGrid, type TownLight } from "@/components/features/landing-page/lib/town-grid.ts";

/** Bytes per vertex: position (12), cell (4), texture (4), normal (4), light (4), birth (4). */
export const VERTEX_BYTES = 32;

export interface MeshData {
    vertices: ArrayBuffer;
    /** Four vertices each; the renderer shares one index buffer for all quads. */
    quads: number;
}

interface VertexLook {
    cell: Cell;
    sway: number;
    layer: number;
    birth: number;
    glow: number;
    /** Drawn as plain black, for the outline around the block under the pointer. */
    ink?: boolean;
}

type Corner = [number, number, number];

/** For each face: its normal, then its corners in 0/1 block units, anticlockwise from outside. */
export const FACES: { normal: Corner; corners: [Corner, Corner, Corner, Corner] }[] = [
    { normal: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
    { normal: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
    { normal: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
    { normal: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
    { normal: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
    { normal: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/** Collects quads into one growing buffer in the renderer's vertex format. */
export class QuadWriter {
    private buffer: ArrayBuffer;
    private floats: Float32Array;
    private bytes: Uint8Array;
    private signed: Int8Array;
    quads = 0;

    constructor(capacity = 1024) {
        this.buffer = new ArrayBuffer(capacity * 4 * VERTEX_BYTES);
        this.floats = new Float32Array(this.buffer);
        this.bytes = new Uint8Array(this.buffer);
        this.signed = new Int8Array(this.buffer);
    }

    reset() {
        this.quads = 0;
    }

    private grow() {
        const next = new ArrayBuffer(this.buffer.byteLength * 2);
        new Uint8Array(next).set(this.bytes);
        this.buffer = next;
        this.floats = new Float32Array(next);
        this.bytes = new Uint8Array(next);
        this.signed = new Int8Array(next);
    }

    /** `uv` in sixteenths, `light` as occlusion, sky and block light, each 0 to 1. */
    quad(points: Corner[], uv: [number, number][], normal: Corner, light: Corner[], look: VertexLook) {
        const start = this.quads * 4 * VERTEX_BYTES;
        if (start + 4 * VERTEX_BYTES > this.buffer.byteLength) this.grow();

        // Split along the brighter diagonal, so shaded corners blend evenly.
        const turn = light[0][0] + light[2][0] < light[1][0] + light[3][0] ? 1 : 0;
        for (let i = 0; i < 4; i++) {
            const from = (i + turn) % 4;
            const byte = start + i * VERTEX_BYTES;
            this.floats.set(points[from], byte / 4);
            this.bytes[byte + 12] = look.cell[0];
            this.bytes[byte + 13] = look.cell[1];
            this.bytes[byte + 14] = look.cell[2];
            this.bytes[byte + 15] = look.sway * 255;
            this.bytes[byte + 16] = uv[from][0];
            this.bytes[byte + 17] = uv[from][1];
            this.bytes[byte + 18] = look.layer;
            this.bytes[byte + 19] = 0;
            this.signed[byte + 20] = normal[0] * 127;
            this.signed[byte + 21] = normal[1] * 127;
            this.signed[byte + 22] = normal[2] * 127;
            this.signed[byte + 23] = look.ink ? 127 : 0;
            this.bytes[byte + 24] = light[from][0] * 255;
            this.bytes[byte + 25] = light[from][1] * 255;
            this.bytes[byte + 26] = light[from][2] * 255;
            this.bytes[byte + 27] = look.glow * 255;
            this.floats[byte / 4 + 7] = look.birth;
        }
        this.quads++;
    }

    /** The bytes written so far, without copying. */
    view(): Uint8Array {
        return this.bytes.subarray(0, this.quads * 4 * VERTEX_BYTES);
    }

    finish(): MeshData {
        return { vertices: this.buffer.slice(0, this.quads * 4 * VERTEX_BYTES), quads: this.quads };
    }
}

export interface MeshSource {
    grid: TownGrid;
    light: TownLight;
    /** When each block appears; a face stays drawn if the block covering it arrives later. */
    birthOf: (x: number, y: number, z: number) => number;
    /** True if the block at this cell covers its neighbours' faces in this mesh. */
    covers: (x: number, y: number, z: number, birth: number) => boolean;
}

const OCCLUSION = [0.42, 0.62, 0.8, 1];

/** Occlusion and smooth light for one corner of a full face, from the four cells that meet there. */
function cornerLight({ grid, light }: MeshSource, cell: Cell, face: number, corner: Corner): Corner {
    const { normal } = FACES[face];
    const axis = normal.findIndex((n) => n !== 0);
    const [u, v] = [0, 1, 2].filter((a) => a !== axis);
    const base = cell.map((c, i) => c + normal[i]) as Cell;
    const du = corner[u] ? 1 : -1;
    const dv = corner[v] ? 1 : -1;
    const sideU = [...base] as Cell;
    sideU[u] += du;
    const sideV = [...base] as Cell;
    sideV[v] += dv;
    const diagonal = [...sideU] as Cell;
    diagonal[v] += dv;

    const solidU = grid.isSolid(...sideU);
    const solidV = grid.isSolid(...sideV);
    const solidD = grid.isSolid(...diagonal);
    const occlusion = OCCLUSION[solidU && solidV ? 0 : 3 - Number(solidU) - Number(solidV) - Number(solidD)];

    let sky = 0;
    let block = 0;
    let count = 0;
    for (const [c, solid] of [[base, false], [sideU, solidU], [sideV, solidV], [diagonal, solidD]] as const) {
        if (solid) continue;
        const index = inGrid(...c) ? cellIndex(...c) : -1;
        sky += index < 0 ? 15 : light.sky[index];
        block += index < 0 ? 0 : light.block[index];
        count++;
    }
    return [occlusion, sky / count / 15, block / count / 15];
}

/** Light for shapes that don't fill their cell: the brightest of the cell and what is above it. */
function cellLight({ light }: MeshSource, [x, y, z]: Cell): Corner {
    const here = cellIndex(x, y, z);
    const above = inGrid(x, y + 1, z) ? cellIndex(x, y + 1, z) : here;
    return [1, Math.max(light.sky[here], light.sky[above]) / 15, Math.max(light.block[here], light.block[above]) / 15];
}

function boxUv(face: number, corner: Corner, box: number[]): [number, number] {
    const at = corner.map((c, i) => box[i + (c ? 3 : 0)]);
    if (face === 0) return [16 - at[2], 16 - at[1]];
    if (face === 1) return [at[2], 16 - at[1]];
    if (face === 2) return [at[0], at[2]];
    if (face === 3) return [at[0], 16 - at[2]];
    if (face === 4) return [at[0], 16 - at[1]];
    return [16 - at[0], 16 - at[1]];
}

function addBox(out: QuadWriter, source: MeshSource, cell: Cell, def: TownBlock, box: number[], birth: number) {
    const own = def.solid ? null : cellLight(source, cell);
    for (let face = 0; face < 6; face++) {
        const { normal, corners } = FACES[face];
        const axis = normal.findIndex((n) => n !== 0);
        const touches = normal[axis] > 0 ? box[axis + 3] === 16 : box[axis] === 0;
        const next = cell.map((c, i) => c + normal[i]) as Cell;
        if (touches && source.covers(...next, birth)) continue;
        if (touches && def.liquid && TOWN_BLOCKS[source.grid.get(...next)].liquid) continue;

        out.quad(
            corners.map((corner) => corner.map((c, i) => cell[i] + box[i + (c ? 3 : 0)] / 16) as Corner),
            corners.map((corner) => boxUv(face, corner, box)),
            normal,
            corners.map((corner) => own ?? cornerLight(source, cell, face, corner)),
            { cell, sway: def.sway, layer: def.layers[face], birth, glow: def.glow },
        );
    }
}

function addPlant(out: QuadWriter, source: MeshSource, cell: Cell, def: TownBlock, birth: number) {
    const [x, y, z] = cell;
    const light = cellLight(source, cell);
    const planes: [number, number, number, number][] = [[0.1, 0.1, 0.9, 0.9], [0.9, 0.9, 0.1, 0.1], [0.1, 0.9, 0.9, 0.1], [0.9, 0.1, 0.1, 0.9]];
    for (const [x0, z0, x1, z1] of planes) {
        out.quad(
            [[x + x0, y, z + z0], [x + x1, y, z + z1], [x + x1, y + 1, z + z1], [x + x0, y + 1, z + z0]],
            [[0, 16], [16, 16], [16, 0], [0, 0]],
            [0, 1, 0],
            [light, light, light, light],
            { cell, sway: def.sway, layer: def.layers[0], birth, glow: def.glow },
        );
    }
}

function addRails(out: QuadWriter, source: MeshSource, cell: Cell, def: TownBlock, birth: number) {
    const [x, y, z] = cell;
    const joins = (dx: number, dz: number) => {
        const neighbour = TOWN_BLOCKS[source.grid.get(x + dx, y, z + dz)];
        return neighbour.shape === "fence" || neighbour.solid;
    };
    for (const [low, high] of [[6, 9], [12, 15]]) {
        if (joins(1, 0)) addBox(out, source, cell, def, [10, low, 7, 16, high, 9], birth);
        if (joins(-1, 0)) addBox(out, source, cell, def, [0, low, 7, 6, high, 9], birth);
        if (joins(0, 1)) addBox(out, source, cell, def, [7, low, 10, 9, high, 16], birth);
        if (joins(0, -1)) addBox(out, source, cell, def, [7, low, 0, 9, high, 6], birth);
    }
}

/** Turns the given cells into quads, leaving out every face nobody can see. */
export function meshCells(source: MeshSource, cells: Iterable<Cell>, out = new QuadWriter(4096)): QuadWriter {
    for (const cell of cells) {
        const def = TOWN_BLOCKS[source.grid.get(...cell)];
        const birth = source.birthOf(...cell);
        if (def.shape === "cross") {
            addPlant(out, source, cell, def, birth);
            continue;
        }
        for (const box of def.boxes) addBox(out, source, cell, def, box, birth);
        if (def.shape === "fence") addRails(out, source, cell, def, birth);
    }
    return out;
}
