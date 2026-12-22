import { blockId } from "@/components/features/landing-page/lib/town-blocks.ts";
import { GRID, TownGrid, type Cell } from "@/components/features/landing-page/lib/town-grid.ts";
import { GROUND, PLAZA, PLOT, QUEST_BOARD, TOWN_CENTRE, YOUR_HOUSE } from "@/components/features/landing-page/config/town-spots.ts";

type Put = (x: number, y: number, z: number, block: string) => void;
type Point = [number, number];

export interface PlannedBlock {
    cell: Cell;
    id: number;
}

/** A steady pseudo-random number for a place, so the town is the same on every visit. */
function hash(x: number, z: number, salt = 0): number {
    let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(salt, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(from: number, to: number, value: number): number {
    const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
}

function noise(x: number, z: number, scale: number, salt: number): number {
    const gx = Math.floor(x / scale);
    const gz = Math.floor(z / scale);
    const tx = smoothstep(0, 1, x / scale - gx);
    const tz = smoothstep(0, 1, z / scale - gz);
    const top = hash(gx, gz, salt) * (1 - tx) + hash(gx + 1, gz, salt) * tx;
    const bottom = hash(gx, gz + 1, salt) * (1 - tx) + hash(gx + 1, gz + 1, salt) * tx;
    return top * (1 - tz) + bottom * tz;
}

function distanceToLine(x: number, z: number, line: Point[]): number {
    let nearest = Infinity;
    for (let i = 0; i < line.length - 1; i++) {
        const [ax, az] = line[i];
        const [bx, bz] = line[i + 1];
        const length = (bx - ax) ** 2 + (bz - az) ** 2;
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length));
        nearest = Math.min(nearest, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
    }
    return nearest;
}

const RIVER: Point[] = [[31, 2], [40, 13], [50, 21], [61, 27], [68, 36], [80, 41]];
/** Every build is connected by road: the one rule of town planning here. */
const ROADS: Point[][] = [
    [[46, 41.5], [63, 41.5]],
    [[42.5, 48], [42.5, 59.5], [55, 59.5]],
    [[34, 43.5], [21, 43.5], [21, 53]],
    [[45.5, 36], [45.5, 9], [55, 9]],
    [[36, 37], [30, 32], [25.5, 31], [25.5, 28]],
];

/** How far the island reaches at this place, from 0 in the middle to 1 at its edge. */
function reach(x: number, z: number): number {
    const dx = x - TOWN_CENTRE.x + 0.5;
    const dz = z - TOWN_CENTRE.z + 0.5;
    const angle = Math.atan2(dz, dx);
    const edge = 34.5 + 1.9 * Math.sin(3 * angle + 1) + 1.4 * Math.sin(5 * angle + 2.4) + 0.9 * Math.sin(9 * angle);
    return Math.hypot(dx, dz) / edge;
}

function isLand(x: number, z: number): boolean {
    return reach(x, z) < 1;
}

function isRiver(x: number, z: number): boolean {
    return distanceToLine(x + 0.5, z + 0.5, RIVER) < 2.5 + noise(x, z, 5, 9) * 0.9;
}

/** The y of the first air block above the land. */
function surface(x: number, z: number): number {
    const library = 1 - smoothstep(9, 15.5, Math.hypot((x - 25) * 0.95, (z - 22.5) * 1.12));
    const back = 1 - smoothstep(2, 9, Math.hypot(x - 11, z - 34));
    const dry = smoothstep(3, 8, distanceToLine(x, z, RIVER));
    return GROUND + Math.round((library * 9 + back * 4 + noise(x, z, 7, 3) * 1.1 * smoothstep(20, 30, Math.hypot(x - 42, z - 46))) * dry);
}

function layLand(put: Put) {
    for (let z = 0; z < GRID.z; z++) {
        for (let x = 0; x < GRID.x; x++) {
            if (!isLand(x, z)) continue;
            const edge = reach(x, z);
            const top = surface(x, z);
            const depth = 3 + (1 - edge ** 1.7) * 15 + noise(x, z, 4, 1) * 5 * (1.1 - edge) + hash(x, z, 5) * 1.6;
            const river = isRiver(x, z);
            for (let y = Math.max(0, Math.round(GROUND - depth)); y < top; y++) {
                const below = top - 1 - y;
                if (river && below === 0) put(x, y, z, "water");
                else if (river && below === 1) put(x, y, z, "sandstone_smooth");
                else if (below === 0) put(x, y, z, "grass");
                else if (below < 4) put(x, y, z, "dirt");
                else put(x, y, z, rock(x, y, z));
            }
        }
    }
    pourWaterfalls(put);
}

/** Stone with the odd vein of ore, because somebody always looks. */
function rock(x: number, y: number, z: number): string {
    const vein = noise(x + y * 3, z - y * 2, 2, 21);
    if (vein > 0.83) {
        const kinds = y < 13 ? ["diamond_ore", "amethyst_block", "gold_ore", "lapis_ore"] : ["coal_ore", "iron_ore", "emerald_ore", "coal_ore"];
        return kinds[Math.floor(noise(x, z, 6, 33) * kinds.length)];
    }
    return y + hash(x, z, 8) * 2 < 15 ? "deepslate" : "stone";
}

function pourWaterfalls(put: Put) {
    for (let z = 1; z < GRID.z - 1; z++) {
        for (let x = 1; x < GRID.x - 1; x++) {
            if (isLand(x, z) || !([[1, 0], [-1, 0], [0, 1], [0, -1]] as Point[]).some(([dx, dz]) => isLand(x + dx, z + dz) && isRiver(x + dx, z + dz))) continue;
            for (let y = 6; y < GROUND; y++) put(x, y, z, "waterfall");
        }
    }
}

function layRoads(put: Put) {
    for (let z = 0; z < GRID.z; z++) {
        for (let x = 0; x < GRID.x; x++) {
            if (!isLand(x, z) || isRiver(x, z)) continue;
            const plaza = Math.hypot(x + 0.5 - PLAZA.x - 0.5, z + 0.5 - PLAZA.z - 0.5);
            const top = surface(x, z) - 1;
            if (plaza < PLAZA.radius + 0.3) {
                const ring = Math.round(plaza) % 3 === 0;
                put(x, top, z, ring ? "stone_andesite_smooth" : hash(x, z, 2) > 0.75 ? "stonebrick_mossy" : "stonebrick");
                continue;
            }
            const road = Math.min(...ROADS.map((line) => distanceToLine(x + 0.5, z + 0.5, line)));
            if (road < 1.15 || (road < 1.7 && hash(x, z, 6) > 0.6)) put(x, top, z, hash(x, z, 4) > 0.88 ? "cobblestone_mossy" : "path");
        }
    }
}

function buildBridge(put: Put) {
    for (let z = 12; z <= 23; z++) {
        for (let x = 43; x <= 47; x++) {
            const arch = z > 13 && z < 22 ? 1 : 0;
            const rail = x === 43 || x === 47;
            const end = z === 13 || z === 22;
            if (rail) {
                put(x, GROUND + arch - 1, z, "log_spruce");
                put(x, GROUND + arch, z, "fence_spruce");
                if (z === 14 || z === 21) put(x, GROUND + arch + 1, z, "lantern");
            } else if (arch) put(x, GROUND, z, "planks_spruce");
            else if (end) put(x, GROUND, z, z === 13 ? "spruce_stairs_s" : "spruce_stairs_n");
        }
    }
}

interface House {
    x: number;
    z: number;
    w: number;
    d: number;
    y: number;
    /** One wall material per floor, from the ground up. */
    walls: string[];
    frame: string;
    /** The roof's stairs for each row, counted from the front eave to the back one. */
    roof: (row: number) => string;
    gable: string;
    /** Which way the ridge runs. */
    ridge: "x" | "z";
    door: Point;
}

const FLOOR_HEIGHT = 4;

/** A timber-framed house: posts at the corners, a beam on every floor, windows between them and a steep roof. */
function buildHouse(put: Put, { x, z, w, d, y, walls, frame, roof, gable, ridge, door }: House) {
    const x1 = x + w - 1;
    const z1 = z + d - 1;
    for (let fx = x; fx <= x1; fx++) for (let fz = z; fz <= z1; fz++) put(fx, y - 1, fz, "planks_spruce");

    walls.forEach((wall, floor) => {
        const base = y + floor * FLOOR_HEIGHT;
        for (let level = 0; level < FLOOR_HEIGHT; level++) {
            for (let fx = x; fx <= x1; fx++) {
                for (let fz = z; fz <= z1; fz++) {
                    const alongX = fz === z || fz === z1;
                    const alongZ = fx === x || fx === x1;
                    if (!alongX && !alongZ) continue;
                    const corner = alongX && alongZ;
                    const step = alongX ? fx - x : fz - z;
                    const span = alongX ? w : d;
                    const inWindow = step > 1 && step < span - 2 && (span < 7 ? true : step % 3 !== 1);
                    if (corner || level === FLOOR_HEIGHT - 1) put(fx, base + level, fz, frame);
                    else put(fx, base + level, fz, inWindow && (level === 1 || level === 2) ? "window" : wall);
                }
            }
        }
    });
    put(door[0], y, door[1], "door_lower");
    put(door[0], y + 1, door[1], "door_upper");
    put(door[0], y + 2, door[1], frame);

    const eave = y + walls.length * FLOOR_HEIGHT;
    const across = ridge === "x" ? d : w;
    const rows = across + 2;
    for (let row = 0; row < rows / 2; row++) {
        const last = rows - 1 - row;
        const from = ridge === "x" ? x - 1 : z - 1;
        const to = ridge === "x" ? x1 + 1 : z1 + 1;
        for (let along = from; along <= to; along++) {
            // Row 0 is the front eave: +z for a ridge along x, +x for one along z.
            const at = (offset: number): Point => (ridge === "x" ? [along, z1 + 1 - offset] : [x1 + 1 - offset, along]);
            const [front, back] = [at(row), at(last)];
            if (row === last) {
                put(front[0], eave + row - 1, front[1], frame);
                continue;
            }
            put(front[0], eave + row - 1, front[1], `${roof(row)}_stairs_${ridge === "x" ? "n" : "w"}`);
            put(back[0], eave + row - 1, back[1], `${roof(last)}_stairs_${ridge === "x" ? "s" : "e"}`);
            if (along === from || along === to || (along !== from + 1 && along !== to - 1)) continue;
            for (let inside = row + 1; inside < last; inside++) {
                const [gx, gz] = at(inside);
                const middle = inside === Math.floor((rows - 1) / 2) || inside === Math.ceil((rows - 1) / 2);
                put(gx, eave + row - 1, gz, middle && row === 1 && rows > 7 ? "window" : row === 0 ? frame : gable);
            }
        }
    }
}

function buildLibrary(put: Put) {
    const [x0, z0, x1, z1] = [18, 18, 32, 26];
    const y = surface(25, 23);
    for (let x = x0 - 1; x <= x1 + 1; x++) {
        for (let z = z0 - 1; z <= z1 + 1; z++) {
            for (let fill = GROUND; fill < y; fill++) put(x, fill, z, "stonebrick");
            put(x, y, z, "quartz_block_side");
        }
    }
    for (let level = 1; level <= 5; level++) {
        for (let x = x0; x <= x1; x++) {
            for (let z = z0; z <= z1; z++) {
                if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
                const step = z === z0 || z === z1 ? x - x0 : z - z0;
                const pillar = step % 2 === 0;
                put(x, y + level, z, pillar || level === 5 || level === 1 ? "quartz_block_side" : "window");
            }
        }
    }
    for (let x = x0 - 1; x <= x1 + 1; x++) {
        for (let z = z0 - 1; z <= z1 + 1; z++) {
            const inset = Math.min(x - x0 + 1, x1 + 1 - x, z - z0 + 1, z1 + 1 - z);
            put(x, y + 6, z, inset === 0 ? "copper_slab" : "oxidized_cut_copper");
            if (inset >= 2) put(x, y + 7, z, inset === 2 ? "copper_slab" : "oxidized_cut_copper");
        }
    }
    // The green dome on its drum of windows.
    const centre = { x: 25, z: 22 };
    for (let dx = -5; dx <= 5; dx++) {
        for (let dz = -5; dz <= 5; dz++) {
            const flat = Math.hypot(dx, dz);
            if (flat > 3.5 && flat < 4.6) for (let level = 8; level <= 10; level++) put(centre.x + dx, y + level, centre.z + dz, (dx + dz) % 2 === 0 && level < 10 ? "window" : "quartz_block_side");
            for (let dy = 0; dy <= 5; dy++) {
                const r = Math.hypot(dx, dy * 0.95, dz);
                if (r < 5 && r > 3.5) put(centre.x + dx, y + 11 + dy, centre.z + dz, hash(dx, dz, dy) > 0.82 ? "weathered_cut_copper" : "oxidized_cut_copper");
            }
        }
    }
    for (let level = 15; level <= 17; level++) put(centre.x, y + level, centre.z, level === 17 ? "lantern" : "wall_stone");
    // The entrance.
    for (let x = 24; x <= 26; x++) for (let level = 1; level <= 3; level++) put(x, y + level, z1, x === 25 ? (level === 1 ? "door_lower" : level === 2 ? "door_upper" : "quartz_block_side") : "quartz_block_side");
    for (const x of [23, 27]) {
        put(x, y + 1, z1 + 1, "wall_stone");
        put(x, y + 2, z1 + 1, "lantern");
    }
}

function buildWindmill(put: Put) {
    const [cx, cz, y] = [17, 49, GROUND];
    for (let level = 0; level < 11; level++) {
        const half = level < 4 ? 2.9 : 2.3;
        for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -3; dz <= 3; dz++) {
                if (Math.hypot(dx, dz) > half) continue;
                const window = (level === 6 && (dx === 0 || dz === 0)) || (level === 2 && dz === 0);
                put(cx + dx, y + level, cz + dz, window && Math.hypot(dx, dz) > half - 1 ? "window" : level < 4 ? "cobblestone" : level === 4 || level === 10 ? "log_spruce" : "calcite");
            }
        }
    }
    for (let level = 0; level < 4; level++) {
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (Math.hypot(dx, dz) <= 3.3 - level) put(cx + dx, y + 11 + level, cz + dz, level === 3 ? "spruce_slab" : "planks_spruce");
    }
    put(cx + 3, y, cz, "door_lower");
    put(cx + 3, y + 1, cz, "door_upper");
}

function plantField(put: Put) {
    for (let x = 14; x <= 27; x++) {
        for (let z = 55; z <= 64; z++) {
            if (!isLand(x, z) || reach(x, z) > 0.95) continue;
            const y = surface(x, z) - 1;
            const edge = x === 14 || x === 27 || z === 55 || z === 64 || reach(x + (x < 40 ? -1 : 1), z + 1) > 0.95;
            if (edge) {
                put(x, y + 1, z, "fence_oak");
                continue;
            }
            if (x === 20) {
                put(x, y, z, "water");
                continue;
            }
            // The farmer's way between the rows.
            if (x === 21) {
                put(x, y, z, "path");
                continue;
            }
            put(x, y, z, "farmland");
            if (x < 20) put(x, y + 1, z, "wheat");
            else if ((x + z) % 3 === 0) put(x, y + 1, z, z < 60 ? "pumpkin" : "melon");
        }
    }
    for (const [x, z] of [[23, 52], [24, 52], [24, 53]] as Point[]) put(x, surface(x, z), z, "hay");
    put(24, surface(24, 52) + 1, 52, "hay");
}

function buildStall(put: Put, x: number, z: number, stripes: [string, string], goods: string[]) {
    const y = surface(x + 1, z + 1);
    for (const [px, pz] of [[x, z], [x + 4, z], [x, z + 3], [x + 4, z + 3]] as Point[]) for (let level = 0; level < 3; level++) put(px, y + level, pz, "fence_spruce");
    for (let sx = x - 1; sx <= x + 5; sx++) {
        for (let sz = z - 1; sz <= z + 4; sz++) {
            const lower = sz === z + 4 || sz === z - 1;
            put(sx, y + (lower ? 2 : 3), sz, stripes[(sx - x + 1) % 2]);
        }
    }
    goods.forEach((block, i) => put(x + i, y, z + 2, block));
    put(x + 2, y + 1, z + 2, "lantern");
}

function buildMarket(put: Put) {
    buildStall(put, 52, 11, ["red_slab", "white_slab"], ["barrel", "pumpkin", "barrel", "melon", "barrel"]);
    buildStall(put, 59, 16, ["pastel_4", "white_slab"], ["barrel", "hay", "barrel", "crafting_table", "chest"]);
}

function buildSquare(put: Put) {
    const y = GROUND;
    // The cherry tree in its round bed.
    for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
            const r = Math.hypot(dx, dz);
            if (r > 2.4) continue;
            put(PLAZA.x + dx, y, PLAZA.z + dz, r > 1.5 ? "quartz_slab" : "grass");
        }
    }
    growCherry(put, PLAZA.x, y + 1, PLAZA.z);
    for (const [x, z] of [[30, 40], [46, 38], [35, 47], [47, 46], [40, 35]] as Point[]) {
        put(x, y, z, "wall_stone");
        put(x, y + 1, z, "fence_spruce");
        put(x, y + 2, z, "fence_spruce");
        put(x, y + 3, z, "lantern");
    }

    // The quest board.
    const { x, z } = QUEST_BOARD;
    for (const px of [x, x + 4]) for (let level = 0; level < 4; level++) put(px, y + level, z, "log_oak");
    for (let bx = x + 1; bx < x + 4; bx++) for (let level = 1; level < 3; level++) put(bx, y + level, z, "notices");
    for (let bx = x - 1; bx <= x + 5; bx++) {
        put(bx, y + 4, z + 1, "dark_oak_stairs_n");
        put(bx, y + 4, z - 1, "dark_oak_stairs_s");
        put(bx, y + 4, z, "planks_big_oak");
        put(bx, y + 5, z, "dark_oak_slab");
    }
    put(x + 6, y, z + 1, "lectern");
}

/** The plot nobody has built on yet: a fence, a sign, and some materials to get started. */
function markPlot(put: Put) {
    for (let x = PLOT.x0; x <= PLOT.x1; x++) {
        for (let z = PLOT.z0; z <= PLOT.z1; z++) {
            if (x !== PLOT.x0 && x !== PLOT.x1 && z !== PLOT.z0 && z !== PLOT.z1) continue;
            if (x === PLOT.x0 && (z === 59 || z === 60)) continue;
            const post = (x === PLOT.x0 || x === PLOT.x1) && (z === PLOT.z0 || z === PLOT.z1);
            put(x, GROUND, z, "fence_birch");
            if (post) put(x, GROUND + 1, z, "lantern");
        }
    }
    put(59, GROUND, 59, "chest");
    put(60, GROUND, 58, "crafting_table");
    put(50, GROUND, 51, "planks_oak");
    put(50, GROUND, 52, "planks_oak");
    put(50, GROUND + 1, 51, "planks_oak");
    put(50, GROUND, 50, "barrel");
}

function growTree(put: Put, x: number, z: number, kind: "oak" | "birch" | "autumn", height: number) {
    const y = surface(x, z);
    const leaf = { oak: "leaves_oak", birch: "leaves_birch", autumn: "red_poplar_leaves" }[kind];
    for (let dy = height - 3; dy <= height + 1; dy++) {
        const r = dy < height - 1 ? 2.5 : dy === height - 1 ? 2.1 : 1.3;
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.hypot(dx, dz) <= r && hash(x + dx, z + dz, dy) > 0.06) put(x + dx, y + dy, z + dz, leaf);
    }
    for (let dy = 0; dy < height; dy++) put(x, y + dy, z, kind === "birch" ? "log_birch" : kind === "autumn" ? "log_spruce" : "log_oak");
}

function growSpruce(put: Put, x: number, z: number, height: number) {
    const y = surface(x, z);
    for (let dy = 2; dy <= height; dy++) {
        const r = dy === height ? 0.5 : (dy % 2 === 0 ? 1 : 0.45) + ((height - dy) / height) * 2.2;
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (Math.hypot(dx, dz) <= r) put(x + dx, y + dy, z + dz, "leaves_spruce");
    }
    for (let dy = 0; dy < height - 1; dy++) put(x, y + dy, z, "log_spruce");
}

function growCherry(put: Put, x: number, y: number, z: number) {
    const puffs: [number, number, number, number][] = [[0, 8, 0, 3.4], [-3, 6.6, 1, 2.7], [3, 7, -1, 2.8], [1, 6.4, 3, 2.6], [-1, 7, -3, 2.6]];
    for (const [px, py, pz, r] of puffs) {
        for (let dx = -4; dx <= 4; dx++) {
            for (let dy = -3; dy <= 3; dy++) {
                for (let dz = -4; dz <= 4; dz++) {
                    if (Math.hypot(dx, dy * 1.5, dz) > r - hash(x + px + dx, z + pz + dz, dy) * 0.7) continue;
                    put(Math.round(x + px + dx), Math.round(y + py + dy), Math.round(z + pz + dz), "leaves_cherry");
                }
            }
        }
    }
    for (let dy = 0; dy < 7; dy++) put(x, y + dy, z, "log_cherry");
    for (const [bx, by, bz] of [[-1, 4, 0], [-2, 5, 1], [1, 5, 0], [2, 5, -1], [0, 5, 1], [1, 5, 2]]) put(x + bx, y + by, z + bz, "log_cherry");
}

function plantTrees(put: Put) {
    const oaks: [number, number, number][] = [[12, 40, 6], [9, 44, 5], [30, 62, 6], [34, 67, 5], [13, 33, 6], [66, 47, 6], [68, 52, 5], [35, 29, 5]];
    const birches: [number, number, number][] = [[66, 57, 5], [40, 69, 5], [8, 38, 6], [28, 69, 5]];
    const spruces: [number, number, number][] = [[50, 5, 9], [57, 7, 8], [64, 11, 10], [68, 18, 9], [66, 23, 7], [70, 25, 8], [40, 7, 8], [36, 20, 8], [38, 26, 6], [13, 24, 9], [16, 15, 8], [22, 12, 9], [28, 11, 7], [57, 22, 7]];
    const autumn: [number, number, number][] = [[50, 28, 6], [63, 33, 5], [9, 49, 5]];
    for (const [x, z, h] of oaks) growTree(put, x, z, "oak", h);
    for (const [x, z, h] of birches) growTree(put, x, z, "birch", h);
    for (const [x, z, h] of autumn) growTree(put, x, z, "autumn", h);
    for (const [x, z, h] of spruces) growSpruce(put, x, z, h);
}

function lightRoads(put: Put) {
    for (const [x, z] of [[52, 43], [59, 40], [39, 55], [45, 60], [29, 45], [23, 46], [47, 26], [43, 30], [47, 11], [28, 32]] as Point[]) {
        const y = surface(x, z);
        put(x, y, z, "fence_spruce");
        put(x, y + 1, z, "fence_spruce");
        put(x, y + 2, z, "lantern");
    }
}

function buildDock(put: Put) {
    for (let x = 62; x <= 66; x++) for (const z of [41, 42]) put(x, GROUND, z, "oak_slab");
    for (const [x, z] of [[66, 40], [66, 43], [62, 43]] as Point[]) {
        put(x, GROUND - 1, z, "log_oak");
        put(x, GROUND, z, "log_oak");
        if (x === 66) put(x, GROUND + 1, z, "lantern");
    }
    put(63, GROUND, 43, "barrel");
    for (const [x, z] of [[64, 34], [70, 38], [58, 26], [53, 23]] as Point[]) if (isRiver(x, z)) put(x, GROUND, z, "lily");
}

/** Flowers and grass wherever the ground is still bare. */
function scatterPlants(grid: TownGrid, put: Put) {
    const grass = blockId("grass");
    const flowers = ["flower_dandelion", "flower_rose", "tulip"];
    for (let z = 0; z < GRID.z; z++) {
        for (let x = 0; x < GRID.x; x++) {
            const y = surface(x, z);
            if (grid.get(x, y - 1, z) !== grass || grid.get(x, y, z) !== 0) continue;
            const inPlot = x >= PLOT.x0 && x <= PLOT.x1 && z >= PLOT.z0 && z <= PLOT.z1;
            const roll = hash(x, z, 12);
            if (inPlot) {
                if (roll > 0.9) put(x, y, z, "tall_grass");
                continue;
            }
            if (roll > 0.955) put(x, y, z, flowers[Math.floor(noise(x, z, 6, 14) * 2.99)]);
            else if (roll > 0.78) put(x, y, z, "tall_grass");
        }
    }
}

/** The whole town, except the house on the plot. */
export function planTown(): TownGrid {
    const grid = new TownGrid();
    const put: Put = (x, y, z, block) => grid.set(x, y, z, blockId(block));

    layLand(put);
    layRoads(put);
    plantTrees(put);
    buildBridge(put);
    buildLibrary(put);
    buildWindmill(put);
    plantField(put);
    buildMarket(put);
    buildSquare(put);

    buildHouse(put, {
        x: 24, z: 45, w: 9, d: 7, y: GROUND, walls: ["wool_colored_white", "wool_colored_white"], frame: "log_oak",
        roof: () => "spruce", gable: "wool_colored_white", ridge: "x", door: [32, 48],
    });
    for (let y = GROUND + 5; y < GROUND + 13; y++) put(27, y, 45, "brick");

    buildHouse(put, {
        x: 53, z: 32, w: 7, d: 7, y: GROUND, walls: ["brick", "planks_birch"], frame: "log_spruce",
        roof: () => "dark_oak", gable: "planks_birch", ridge: "z", door: [56, 38],
    });
    for (let y = GROUND + 5; y < GROUND + 12; y++) put(57, y, 33, "brick");

    buildHouse(put, {
        x: 30, z: 55, w: 6, d: 5, y: GROUND, walls: ["mud_bricks"], frame: "log_spruce",
        roof: () => "brick", gable: "planks_oak", ridge: "x", door: [35, 57],
    });

    markPlot(put);
    lightRoads(put);
    buildDock(put);
    scatterPlants(grid, put);
    return grid;
}

/** Your house, in the order somebody would build it: floor, walls, roof, then the finishing touches. */
export function planYourHouse(): PlannedBlock[] {
    const blocks = new Map<string, PlannedBlock>();
    const put: Put = (x, y, z, block) => blocks.set(`${x},${y},${z}`, { cell: [x, y, z], id: blockId(block) });
    const { x, z, w, d } = YOUR_HOUSE;
    const door: Point = [x + 3, z + d - 1];

    buildHouse(put, {
        x, z, w, d, y: GROUND, walls: ["calcite"], frame: "log_cherry",
        roof: (row) => `pastel_${row % 8}`, gable: "cherry_planks", ridge: "x", door,
    });
    const structure = [...blocks.values()].sort((a, b) => a.cell[1] - b.cell[1] || a.cell[2] - b.cell[2] || a.cell[0] - b.cell[0]);

    blocks.clear();
    for (let y = GROUND + 4; y < GROUND + 9; y++) put(x + 5, y, z + 1, "brick");
    for (let px = 50; px <= 55; px++) put(px, GROUND - 1, z + d + 2, "path");
    put(door[0], GROUND - 1, z + d, "path");
    put(door[0], GROUND - 1, z + d + 1, "path");
    for (const [fx, flower] of [[x, "tulip"], [x + 1, "flower_dandelion"], [x + 5, "flower_rose"], [x + 6, "tulip"]] as const) put(fx, GROUND, z + d, flower);
    put(door[0] - 1, GROUND, z + d, "fence_birch");
    put(door[0] - 1, GROUND + 1, z + d, "lantern");
    put(door[0] + 1, GROUND, z + d, "fence_birch");
    put(door[0] + 1, GROUND + 1, z + d, "lantern");
    return [...structure, ...blocks.values()];
}
