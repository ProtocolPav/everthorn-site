/**
 * Which files the asset sync takes from Mojang's Bedrock resource pack.
 *
 * To update after a game release: change PACK_VERSION to a newer tag of
 * https://github.com/Mojang/bedrock-samples and run `bun run sync:mc`.
 * Only what's listed here (plus block and item fallbacks, see sync.ts) is
 * copied into public/mc, so the site never serves the whole pack.
 */

const PACK_VERSION = "v1.26.70.3";
const PACK_REPO = "https://github.com/Mojang/bedrock-samples.git";

/** Where a mob's face sits in its entity texture, in base pixels. */
interface MobFace {
    /** Path under textures/entity, without extension. */
    texture: string;
    /** Width of the texture the coordinates below are for. */
    textureWidth: number;
    face: [x: number, y: number, width: number, height: number];
    /** Top-left of the overlay (hat) layer's face, drawn over the face. */
    overlay?: [x: number, y: number];
}

/**
 * Mob faces for the bestiary, keyed by entity id without namespace. Mobs whose
 * texture layout doesn't have a flat front face (blaze, sheep, slime, vex…) are left
 * out; the site shows their spawn egg instead.
 */
const MOB_FACES: Record<string, MobFace> = {
    zombie: { texture: "zombie/zombie", textureWidth: 64, face: [8, 8, 8, 8], overlay: [40, 8] },
    husk: { texture: "zombie/husk", textureWidth: 64, face: [8, 8, 8, 8], overlay: [40, 8] },
    drowned: { texture: "zombie/drowned", textureWidth: 64, face: [8, 8, 8, 8], overlay: [40, 8] },
    zombie_villager: { texture: "zombie_villager2/zombie-villager", textureWidth: 64, face: [8, 8, 8, 10] },
    villager: { texture: "villager2/villager", textureWidth: 64, face: [8, 8, 8, 10] },
    skeleton: { texture: "skeleton/skeleton", textureWidth: 64, face: [8, 8, 8, 8] },
    stray: { texture: "skeleton/stray", textureWidth: 64, face: [8, 8, 8, 8] },
    bogged: { texture: "skeleton/bogged", textureWidth: 64, face: [8, 8, 8, 8] },
    wither_skeleton: { texture: "skeleton/wither_skeleton", textureWidth: 64, face: [8, 8, 8, 8] },
    creeper: { texture: "creeper/creeper", textureWidth: 64, face: [8, 8, 8, 8] },
    spider: { texture: "spider/spider", textureWidth: 64, face: [40, 12, 8, 8] },
    cave_spider: { texture: "spider/cave_spider", textureWidth: 64, face: [40, 12, 8, 8] },
    enderman: { texture: "enderman/enderman", textureWidth: 64, face: [8, 8, 8, 8] },
    ghast: { texture: "ghast/ghast", textureWidth: 64, face: [16, 16, 16, 16] },
    piglin: { texture: "piglin/piglin", textureWidth: 64, face: [8, 8, 10, 8] },
    piglin_brute: { texture: "piglin/piglin_brute", textureWidth: 64, face: [8, 8, 10, 8] },
    pillager: { texture: "pillager", textureWidth: 64, face: [8, 8, 8, 10] },
    vindicator: { texture: "vindicator", textureWidth: 64, face: [8, 8, 8, 10] },
    evocation_illager: { texture: "illager/evoker", textureWidth: 64, face: [8, 8, 8, 10] },
    witch: { texture: "witch", textureWidth: 64, face: [8, 8, 8, 10] },
    phantom: { texture: "phantom", textureWidth: 64, face: [5, 5, 7, 3] },
    guardian: { texture: "guardian", textureWidth: 64, face: [16, 16, 12, 12] },
    elder_guardian: { texture: "guardian_elder", textureWidth: 64, face: [16, 16, 12, 12] },
    warden: { texture: "warden/warden", textureWidth: 128, face: [10, 42, 16, 16] },
    wolf: { texture: "wolf/wolf", textureWidth: 64, face: [4, 4, 6, 6] },
    cow: { texture: "cow/cow", textureWidth: 64, face: [6, 6, 8, 8] },
    pig: { texture: "pig/pig", textureWidth: 64, face: [8, 8, 8, 8] },
    chicken: { texture: "chicken/chicken", textureWidth: 64, face: [3, 3, 4, 6] },
};

/** UI sprites, by file name under textures/ui. Nine-slice data comes from the matching .json. */
const UI_SPRITES = [
    "background_panel",
    "dialog_background_opaque",
    "purpleBorder",
    "tooltip_default_background",
    "tooltip_notification_default_background",
    "toast_divider",
    "cell_image",
    "cell_image_darkgrey",
    "button_borderless_light",
    "button_borderless_lighthover",
    "button_borderless_lightpressed",
    "hotbar_0",
    "hotbar_1",
    "hotbar_2",
    "hotbar_3",
    "hotbar_4",
    "hotbar_5",
    "hotbar_6",
    "hotbar_7",
    "hotbar_8",
    "hotbar_start_cap",
    "hotbar_end_cap",
    "heart",
    "heart_half",
    "heart_background",
    "experiencebarempty",
    "experiencebarfull",
    "experiencenub",
    "empty_progress_bar",
    "filled_progress_bar",
    "loom_banner_empty",
    "loom_dye_empty",
    "loom_pattern_item_empty",
    "achievements",
];

/** Block textures used as slide backgrounds and grounds, by name under textures/blocks. */
/**
 * Textures the game colours at runtime by biome. Bedrock ships them grey, so
 * the sync multiplies in the plains colour to match what players see.
 */
const GROUND_TINTS: Record<string, string> = {
    grass_top: "#91BD59",
};

const GROUND_TEXTURES = [
    "dirt",
    "grass_top",
    "grass_side_carried",
    // Concrete, for the playtime heat grid: one block, five colours, dark to bright.
    "concrete_purple",
    "concrete_blue",
    "concrete_cyan",
    "concrete_lime",
    "concrete_yellow",
    "stone",
    "cobblestone",
    "deepslate/deepslate",
    "deepslate/deepslate_tiles",
    "deepslate/cobbled_deepslate",
    "tuff",
    "tuff_bricks",
    "bedrock",
    "netherrack",
    "nether_brick",
    "blackstone",
    "polished_blackstone_bricks",
    "end_stone",
    "end_bricks",
    "obsidian",
    "crying_obsidian",
    "planks_oak",
    "planks_spruce",
    "bookshelf",
    "loom_front",
    "loom_side",
    "loom_top",
    "brick",
    "sculk",
    "amethyst_block",
    "diamond_block",
    "gold_block",
    "emerald_block",
    "iron_block",
    "coal_block",
    "lapis_block",
    "redstone_block",
    "diamond_ore",
    "deepslate/deepslate_diamond_ore",
    "gold_ore",
    "iron_ore",
    "coal_ore",
    "emerald_ore",
    "lapis_ore",
    "redstone_ore",
    "copper_ore",
    "ancient_debris_side",
    "quartz_ore",
    "nether_gold_ore",
    "portal",
    "end_portal",
    "wool_colored_white",
];

/** Other single textures, by path under textures. */
const EXTRA_TEXTURES = [
    "environment/destroy_stage_0",
    "environment/destroy_stage_1",
    "environment/destroy_stage_2",
    "environment/destroy_stage_3",
    "environment/destroy_stage_4",
    "environment/destroy_stage_5",
    "environment/destroy_stage_6",
    "environment/destroy_stage_7",
    "environment/destroy_stage_8",
    "environment/destroy_stage_9",
    "items/banner_pattern",
    "items/fireworks",
    "items/clock_item",
    "items/map_filled",
    "items/compass_item",
    "items/book_writable",
    "items/totem",
];

/** Sounds, by path under sounds without extension. The key is how the site asks for it. */
const SOUNDS: Record<string, string> = {
    "note.harp": "note/harp",
    "note.bass": "note/bass",
    "note.bd": "note/bd",
    "note.snare": "note/snare",
    "note.hat": "note/hat",
    "note.bell": "note/bell",
    "note.pling": "note/pling",
    "note.flute": "note/flute",
    "note.chime": "note/icechime",
    "note.xylophone": "note/xylobone",
    "note.iron_xylophone": "note/iron_xylophone",
    "note.guitar": "note/guitar",
    "note.bit": "note/bit",
    "note.banjo": "note/banjo",
    "note.didgeridoo": "note/didgeridoo",
    "note.cow_bell": "note/cow_bell",
    "ui.click": "random/click",
    "ui.pop": "random/pop",
    "ui.toast": "random/toast",
    "ui.orb": "random/orb",
    "ui.levelup": "random/levelup",
    "ui.page": "item/book/open_flip1",
    "ui.map": "ui/cartography_table/drawmap1",
    "block.break": "random/break",
    "block.chest_open": "random/chestopen",
    "block.anvil": "random/anvil_use",
    "block.bell": "block/bell/bell_use01",
    "block.enchant": "block/enchanting_table/enchant1",
    "loom.select": "ui/loom/select_pattern1",
    "loom.take": "ui/loom/take_result1",
    "dig.stone": "dig/stone1",
    "dig.grass": "dig/grass1",
    "dig.gravel": "dig/gravel1",
    "dig.wood": "dig/wood1",
    "firework.launch": "fireworks/launch1",
    "firework.blast": "fireworks/blast1",
    "firework.large_blast": "fireworks/largeBlast1",
    "firework.twinkle": "fireworks/twinkle1",
    "portal.travel": "portal/travel",
    "mob.zombie": "mob/zombie/say1",
    "mob.skeleton": "mob/skeleton/say1",
    "mob.creeper": "mob/creeper/say1",
    "mob.spider": "mob/spider/say1",
    "mob.enderman": "mob/endermen/idle1",
    "mob.ghast": "mob/ghast/moan1",
};

/** Banner pattern files are taken whole from textures/entity/banner. */
const BANNER_FOLDER = "entity/banner";

/** The front face of a banner in its 64×64 texture (same layout as Java). */
const BANNER_FRONT: [x: number, y: number, width: number, height: number] = [1, 1, 20, 40];

export {
    BANNER_FOLDER,
    BANNER_FRONT,
    EXTRA_TEXTURES,
    GROUND_TEXTURES,
    GROUND_TINTS,
    MOB_FACES,
    PACK_REPO,
    PACK_VERSION,
    SOUNDS,
    UI_SPRITES,
};
export type { MobFace };
