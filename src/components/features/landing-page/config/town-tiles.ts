/**
 * Every 16×16 tile the block town draws with, in atlas order: a tile's place in
 * this list is its layer in the texture. After changing it, run
 * `bun run build:town-tiles` to pack `public/landing/town-tiles.png` again.
 */

/** Tiles copied from the game's own textures (`scripts/tiles/<name>.png`). */
export const COPIED_TILES = [
    "dirt", "stone", "deepslate", "coal_ore", "iron_ore", "gold_ore", "diamond_ore", "emerald_ore", "lapis_ore",
    "amethyst_block", "bookshelf", "brick", "calcite", "cherry_planks", "cobblestone", "cobblestone_mossy", "stonebrick",
    "stonebrick_mossy", "planks_oak", "planks_spruce", "planks_big_oak", "planks_birch", "log_oak", "oxidized_cut_copper",
    "weathered_cut_copper", "quartz_block_side", "wool_colored_red", "wool_colored_white", "pumpkin_side", "melon_side",
    "flower_dandelion", "flower_rose", "azalea_leaves_flowers", "stone_andesite_smooth", "sea_lantern", "mud_bricks",
    "poplar_log_side", "door_wood_upper", "sandstone_smooth", "trapdoor", "red_poplar_leaves", "furnace_side",
] as const;

/** Tiles painted by `scripts/build-tiles.ts`. */
export const PAINTED_TILES = [
    "grass_top", "grass_side", "path_top", "path_side", "leaves_oak", "leaves_spruce", "leaves_cherry", "leaves_birch",
    "log_birch", "log_cherry", "log_top", "lantern", "lantern_top", "glass", "window_lit", "water", "waterfall", "door_lower",
    "sign", "notices", "hay_side", "hay_top", "farmland", "wheat", "barrel_side", "barrel_top", "chest_front", "chest_side",
    "tulip", "lily", "cloud", "smoke", "ember", "crafting_top", "crafting_side", "sail", "tall_grass", "berries",
] as const;

/** The signature gradient as eight colours: one per neighbour, and one for you. */
export const PASTELS = ["#e2b8ff", "#ffc49f", "#ffef9f", "#b4f5b4", "#abe4ff", "#b3c0ff", "#cfb3ff", "#ffb3d9"] as const;

/** The look of each person: skin, hair, eyes and trousers. Their shirt is the pastel at the same place. */
export const PEOPLE_LOOKS = [
    { skin: "#e8b48c", hair: "#5a3620", eyes: "#4a6fc9", legs: "#3b3f63" },
    { skin: "#8d5a3a", hair: "#1f1613", eyes: "#2b1a12", legs: "#4d4a45" },
    { skin: "#f2cba6", hair: "#c9762c", eyes: "#3f8a4d", legs: "#2f4a5e" },
    { skin: "#c68a5e", hair: "#2a1c17", eyes: "#3a2417", legs: "#5b4332" },
    { skin: "#f0c8a8", hair: "#e6cf82", eyes: "#4a8fc9", legs: "#37506b" },
    { skin: "#6b412a", hair: "#3a2a26", eyes: "#1d1410", legs: "#6a6660" },
    { skin: "#edbb95", hair: "#8d8f98", eyes: "#55606e", legs: "#433a5c" },
    { skin: "#d9a377", hair: "#6a3b2a", eyes: "#356b52", legs: "#3c4a70" },
] as const;

const PEOPLE_PARTS = ["face", "hair", "shirt", "arm", "legs"] as const;

export type CopiedTile = (typeof COPIED_TILES)[number];
export type PaintedTile = (typeof PAINTED_TILES)[number];
export type PersonPart = (typeof PEOPLE_PARTS)[number];
export type TileName = CopiedTile | PaintedTile | `pastel_${number}` | `${PersonPart}_${number}`;

export const TILE_NAMES: TileName[] = [
    ...COPIED_TILES,
    ...PAINTED_TILES,
    ...PASTELS.map((_, i) => `pastel_${i}` as const),
    ...PEOPLE_LOOKS.flatMap((_, i) => PEOPLE_PARTS.map((part) => `${part}_${i}` as const)),
];

/** The tiles of a block that is drawn outside the town, in the hotbar or beside text. */
export interface BlockTiles {
    top: TileName;
    side: TileName;
    /** The side in the shade, when it is a different tile. */
    shade?: TileName;
    /** Drawn as one flat tile, like a flower. */
    flat?: boolean;
}

export const TILE_SIZE = 16;
/** Tiles per row in the packed image. */
export const ATLAS_COLUMNS = 16;

const layers = new Map(TILE_NAMES.map((name, layer) => [name, layer]));

/** The texture layer of a tile. */
export function tileLayer(name: TileName): number {
    const layer = layers.get(name);
    if (layer === undefined) throw new Error(`Unknown town tile: ${name}`);
    return layer;
}
