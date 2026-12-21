import { getItemTexture } from "../../../../lib/item-textures.ts";

import assets from "../generated/mc-assets.json";

/** The 16 dye colours, the only colours a real banner can have. */
const DYE_COLORS = {
    white: "#F9FFFE",
    orange: "#F9801D",
    magenta: "#C74EBD",
    light_blue: "#3AB3DA",
    yellow: "#FED83D",
    lime: "#80C71F",
    pink: "#F38BAA",
    gray: "#474F52",
    light_gray: "#9D9D97",
    cyan: "#169C9C",
    purple: "#8932B8",
    blue: "#3C44AA",
    brown: "#835432",
    green: "#5E7C16",
    red: "#B02E26",
    black: "#1D1D21",
} as const;

type DyeColor = keyof typeof DYE_COLORS;

interface McUiSprite {
    src: string;
    width: number;
    height: number;
    slice: number[] | null;
    base: number[];
}

const blocks: Record<string, string> = assets.blocks;
const items: Record<string, string> = assets.items;
const mobs: Record<string, string> = assets.mobs;
const patterns: Record<string, string> = assets.banner.patterns;
const sounds: Record<string, string> = assets.sounds;
const grounds: Record<string, string> = assets.grounds;
const extras: Record<string, string> = assets.extras;
const ui: Record<string, McUiSprite> = assets.ui;

function withNamespace(id: string): string {
    return id.includes(":") ? id : `minecraft:${id}`;
}

/**
 * An icon for a block or item id: the 3D render from minecraft-textures
 * first, then the flat texture synced from the Bedrock pack, else null.
 */
function mcIcon(id: string | null | undefined): string | null {
    if (!id) return null;
    const full = withNamespace(id);
    return getItemTexture(full) ?? blocks[full] ?? items[full] ?? null;
}

/** Bedrock mob ids that Java (and so the spawn egg icons) names differently. */
const BEDROCK_MOBS: Record<string, string> = {
    "minecraft:zombie_pigman": "minecraft:zombified_piglin",
    "minecraft:evocation_illager": "minecraft:evoker",
    "minecraft:villager_v2": "minecraft:villager",
    "minecraft:zombie_villager_v2": "minecraft:zombie_villager",
    "minecraft:tropicalfish": "minecraft:tropical_fish",
};

/** A Bedrock mob id in the name Java uses, e.g. zombie_pigman -> zombified_piglin. */
function javaMobId(id: string): string {
    const full = withNamespace(id);
    return BEDROCK_MOBS[full] ?? full;
}

/** A mob's face, falling back to its spawn egg icon. */
function mcMobFace(id: string | null | undefined): string | null {
    if (!id) return null;
    const full = withNamespace(id);
    return mobs[full] ?? mobs[javaMobId(full)] ?? mcIcon(`${javaMobId(full)}_spawn_egg`);
}

function isDyeColor(value: string): value is DyeColor {
    return value in DYE_COLORS;
}

function dyeHex(color: string): string {
    return isDyeColor(color) ? DYE_COLORS[color] : DYE_COLORS.white;
}

/** In-game names of the banner patterns, by their Bedrock texture name. */
const PATTERN_NAMES: Record<string, string> = {
    border: "Bordure",
    bricks: "Field Masoned",
    circle: "Roundel",
    creeper: "Creeper Charge",
    cross: "Saltire",
    curly_border: "Bordure Indented",
    diagonal_left: "Per Bend Sinister",
    diagonal_right: "Per Bend",
    diagonal_up_left: "Per Bend Inverted",
    diagonal_up_right: "Per Bend Sinister Inverted",
    flow: "Flow",
    flower: "Flower Charge",
    globe: "Globe",
    gradient: "Gradient",
    gradient_up: "Base Gradient",
    guster: "Guster",
    half_horizontal: "Per Fess",
    half_horizontal_bottom: "Per Fess Inverted",
    half_vertical: "Per Pale",
    half_vertical_right: "Per Pale Inverted",
    mojang: "Thing",
    piglin: "Snout",
    rhombus: "Lozenge",
    skull: "Skull Charge",
    small_stripes: "Paly",
    square_bottom_left: "Base Dexter Canton",
    square_bottom_right: "Base Sinister Canton",
    square_top_left: "Chief Dexter Canton",
    square_top_right: "Chief Sinister Canton",
    straight_cross: "Cross",
    stripe_bottom: "Base",
    stripe_center: "Pale",
    stripe_downleft: "Bend Sinister",
    stripe_downright: "Bend",
    stripe_left: "Pale Dexter",
    stripe_middle: "Fess",
    stripe_right: "Pale Sinister",
    stripe_top: "Chief",
    triangle_bottom: "Chevron",
    triangle_top: "Inverted Chevron",
    triangles_bottom: "Base Indented",
    triangles_top: "Chief Indented",
};

/** A banner pattern's in-game name, e.g. "rhombus" -> "Lozenge". */
function bannerPatternName(pattern: string): string {
    return PATTERN_NAMES[pattern] ?? pattern.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

/** The front-face mask of a banner pattern, e.g. "gradient_up". */
function bannerPattern(pattern: string): string | null {
    return patterns[pattern] ?? null;
}

const BANNER_BASE: string = assets.banner.base;

/** A sound by its key in scripts/mc-assets/manifest.ts, e.g. "ui.click". */
function mcSound(key: string): string | null {
    return sounds[key] ?? null;
}

/** A block texture for backgrounds, e.g. "deepslate_tiles". */
function mcGround(name: string): string | null {
    return grounds[name] ?? null;
}

/** Other synced textures, e.g. "destroy_stage_3" or "clock_item". */
function mcExtra(name: string): string | null {
    return extras[name] ?? null;
}

function mcUiSprite(name: string): McUiSprite | null {
    return ui[name] ?? null;
}

const MC_ASSETS_SOURCE: string = assets.source;

export {
    BANNER_BASE,
    bannerPatternName,
    javaMobId,
    DYE_COLORS,
    MC_ASSETS_SOURCE,
    bannerPattern,
    dyeHex,
    isDyeColor,
    mcExtra,
    mcGround,
    mcIcon,
    mcMobFace,
    mcSound,
    mcUiSprite,
};
export type { DyeColor, McUiSprite };
