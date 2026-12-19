import { getItemTexture } from "./item-textures.ts";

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

/** A mob's face, falling back to its spawn egg icon. */
/** Bedrock mob ids that Java (and so the spawn egg icons) names differently. */
const BEDROCK_MOBS: Record<string, string> = {
    "minecraft:zombie_pigman": "minecraft:zombified_piglin",
    "minecraft:evocation_illager": "minecraft:evoker",
    "minecraft:villager_v2": "minecraft:villager",
    "minecraft:zombie_villager_v2": "minecraft:zombie_villager",
    "minecraft:tropicalfish": "minecraft:tropical_fish",
    "minecraft:snow_golem": "minecraft:snow_golem",
    "minecraft:mooshroom": "minecraft:mooshroom",
};

/** A Bedrock mob id in the name Java uses, e.g. zombie_pigman -> zombified_piglin. */
function javaMobId(id: string): string {
    const full = withNamespace(id);
    return BEDROCK_MOBS[full] ?? full;
}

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
