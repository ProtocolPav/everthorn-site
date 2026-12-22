import { tileLayer, type TileName } from "@/components/features/landing-page/config/town-tiles.ts";

/** A box inside a block, in sixteenths: x0, y0, z0, x1, y1, z1. */
type Box = [number, number, number, number, number, number];

/** Faces in the order +x, -x, +y, -y, +z, -z. */
type FaceLayers = [number, number, number, number, number, number];

export interface TownBlock {
    name: string;
    layers: FaceLayers;
    boxes: Box[];
    /** `cross` draws two crossed planes (plants), `fence` adds rails towards its neighbours. */
    shape: "boxes" | "cross" | "fence";
    /** Fills its whole cell, so it hides the faces it touches and blocks light. */
    solid: boolean;
    /** Block light it gives off, 0 to 15. */
    light: number;
    /** Shines by itself at night, 0 to 1. */
    glow: number;
    /** How far it moves in the wind, 0 to 1. */
    sway: number;
    liquid: boolean;
}

type Tiles = TileName | { top: TileName; side: TileName; bottom?: TileName; front?: TileName };
type Facing = "n" | "e" | "s" | "w";

const FULL: Box = [0, 0, 0, 16, 16, 16];
const registry: TownBlock[] = [];
const ids = new Map<string, number>();

function define(name: string, tiles: Tiles, options: Partial<Omit<TownBlock, "name" | "layers">> = {}) {
    const faces = typeof tiles === "string" ? { top: tiles, side: tiles } : tiles;
    const side = tileLayer(faces.side);
    const front = tileLayer(("front" in faces && faces.front) || faces.side);
    const top = tileLayer(faces.top);
    const bottom = tileLayer(("bottom" in faces && faces.bottom) || faces.top);
    const boxes = options.boxes ?? [FULL];
    const shape = options.shape ?? "boxes";

    ids.set(name, registry.length);
    registry.push({
        name,
        layers: [front, side, top, bottom, front, side],
        boxes,
        shape,
        solid: shape === "boxes" && boxes[0] === FULL && !options.liquid,
        light: 0,
        glow: 0,
        sway: 0,
        liquid: false,
        ...options,
    });
}

/** Stairs whose high half is towards `facing`, one block per direction. */
function defineStairs(name: string, tile: TileName) {
    const high: Record<Facing, Box> = {
        n: [0, 8, 0, 16, 16, 8],
        s: [0, 8, 8, 16, 16, 16],
        w: [0, 8, 0, 8, 16, 16],
        e: [8, 8, 0, 16, 16, 16],
    };
    for (const facing of Object.keys(high) as Facing[]) {
        define(`${name}_stairs_${facing}`, tile, { boxes: [[0, 0, 0, 16, 8, 16], high[facing]] });
    }
}

function defineSlab(name: string, tile: TileName) {
    define(`${name}_slab`, tile, { boxes: [[0, 0, 0, 16, 8, 16]] });
}

function definePlant(name: TileName, sway = 0.6) {
    define(name, name, { shape: "cross", sway });
}

define("air", "cloud", { boxes: [] });

for (const name of [
    "dirt", "stone", "deepslate", "coal_ore", "iron_ore", "gold_ore", "diamond_ore", "emerald_ore", "lapis_ore", "bookshelf",
    "brick", "calcite", "cherry_planks", "cobblestone", "cobblestone_mossy", "stonebrick", "stonebrick_mossy", "planks_oak",
    "planks_spruce", "planks_big_oak", "planks_birch", "oxidized_cut_copper", "weathered_cut_copper", "quartz_block_side",
    "wool_colored_red", "wool_colored_white", "stone_andesite_smooth", "mud_bricks", "sandstone_smooth",
] as const) {
    define(name, name);
}

define("amethyst_block", "amethyst_block", { light: 6 });
define("sea_lantern", "sea_lantern", { light: 15, glow: 0.9 });
define("grass", { top: "grass_top", side: "grass_side", bottom: "dirt" });
define("path", { top: "path_top", side: "path_side", bottom: "dirt" }, { boxes: [[0, 0, 0, 16, 15, 16]] });
define("farmland", { top: "farmland", side: "dirt" }, { boxes: [[0, 0, 0, 16, 15, 16]] });
define("log_oak", { top: "log_top", side: "log_oak" });
define("log_spruce", { top: "log_top", side: "poplar_log_side" });
define("log_birch", { top: "log_top", side: "log_birch" });
define("log_cherry", { top: "log_top", side: "log_cherry" });
for (const name of ["leaves_oak", "leaves_birch", "leaves_spruce", "leaves_cherry", "red_poplar_leaves", "azalea_leaves_flowers"] as const) {
    define(name, name, { sway: 0.35 });
}
define("pumpkin", { top: "pumpkin_side", side: "pumpkin_side" });
define("melon", { top: "melon_side", side: "melon_side" });
define("hay", { top: "hay_top", side: "hay_side" });
define("barrel", { top: "barrel_top", side: "barrel_side" });
define("crafting_table", { top: "crafting_top", side: "crafting_side" });
define("furnace", { top: "stone", side: "furnace_side" });
define("chest", { top: "chest_side", side: "chest_side", front: "chest_front" }, { boxes: [[1, 0, 1, 15, 14, 15]] });
define("window", "window_lit", { light: 9, glow: 0.9 });
define("glass", "glass");
define("door_lower", "door_lower");
define("door_upper", "door_wood_upper");
define("trapdoor", "trapdoor", { boxes: [[0, 0, 0, 16, 3, 16]] });
define("lantern", { top: "lantern_top", side: "lantern" }, { boxes: [[4, 0, 4, 12, 9, 12], [6, 9, 6, 10, 11, 10]], light: 14, glow: 0.9 });
define("fence_oak", "planks_oak", { shape: "fence", boxes: [[6, 0, 6, 10, 16, 10]] });
define("fence_spruce", "planks_spruce", { shape: "fence", boxes: [[6, 0, 6, 10, 16, 10]] });
define("fence_birch", "planks_birch", { shape: "fence", boxes: [[6, 0, 6, 10, 16, 10]] });
define("wall_stone", "stonebrick", { shape: "fence", boxes: [[4, 0, 4, 12, 16, 12]] });
define("notices", { top: "planks_big_oak", side: "planks_big_oak", front: "notices" }, { boxes: [[0, 0, 5, 16, 16, 11]] });
define("sign_post", { top: "planks_oak", side: "sign" }, { boxes: [[7, 0, 7, 9, 9, 9], [0, 8, 6, 16, 16, 10]] });
define("lectern", { top: "planks_oak", side: "bookshelf", front: "planks_oak" }, { boxes: [[2, 0, 2, 14, 2, 14], [4, 2, 4, 12, 13, 12], [1, 13, 1, 15, 16, 15]] });
define("lily", "lily", { boxes: [[0, 0, 0, 16, 0.4, 16]] });
define("water", "water", { boxes: [[0, 0, 0, 16, 14, 16]], liquid: true });
define("waterfall", "waterfall", { boxes: [[0, 0, 0, 16, 16, 16]], liquid: true });
for (let i = 0; i < 8; i++) {
    define(`pastel_${i}`, `pastel_${i}`);
    define(`carpet_${i}`, `pastel_${i}`, { boxes: [[0, 0, 0, 16, 1, 16]] });
    defineStairs(`pastel_${i}`, `pastel_${i}`);
}
define("carpet_red", "wool_colored_red", { boxes: [[0, 0, 0, 16, 1, 16]] });

definePlant("flower_dandelion");
definePlant("flower_rose");
definePlant("tulip");
definePlant("tall_grass", 0.9);
definePlant("wheat", 0.8);
definePlant("berries", 0.3);

defineStairs("oak", "planks_oak");
defineStairs("spruce", "planks_spruce");
defineStairs("dark_oak", "planks_big_oak");
defineStairs("brick", "brick");
defineStairs("copper", "oxidized_cut_copper");
defineStairs("stonebrick", "stonebrick");
defineStairs("cherry", "cherry_planks");
defineStairs("quartz", "quartz_block_side");
defineSlab("oak", "planks_oak");
defineSlab("spruce", "planks_spruce");
defineSlab("dark_oak", "planks_big_oak");
defineSlab("copper", "oxidized_cut_copper");
defineSlab("quartz", "quartz_block_side");
defineSlab("cherry", "cherry_planks");
defineSlab("red", "wool_colored_red");
defineSlab("white", "wool_colored_white");

/** Every block the town knows, by id. Air is 0. */
export const TOWN_BLOCKS: readonly TownBlock[] = registry;
export const AIR = 0;

export function blockId(name: string): number {
    const id = ids.get(name);
    if (id === undefined) throw new Error(`Unknown town block: ${name}`);
    return id;
}
