// Sample Rollback used by /rollback/dev and the tests. Shapes match
// NexusCore's responses; the numbers are made up.
import type { MyRollback } from "@/components/features/rollback/server/rollback-server.ts";
import type { RollbackServerOut } from "@/components/features/rollback/types";

function hourly(): number[] {
    // Evenings in the UK, quieter mornings.
    return [5400, 2600, 900, 200, 0, 0, 0, 300, 600, 900, 1500, 2100, 3000, 3600, 4200, 5100, 7200, 9600, 13800, 18600, 21300, 19800, 15600, 9800].map(
        (s) => s * 26,
    );
}

function daily(): Record<string, number> {
    const days: Record<string, number> = {};
    const start = Date.UTC(2026, 0, 1);
    for (let d = 0; d < 359; d++) {
        const seed = Math.sin(d * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        if (r < 0.28) continue;
        const date = new Date(start + d * 86_400_000).toISOString().slice(0, 10);
        days[date] = Math.round(1200 + r * r * 14_000);
    }
    return days;
}

const FIXTURE_ROLLBACK: MyRollback = {
    year: 2026,
    thorny_id: 42,
    gamertag: "ProtocolPav",
    xuid: "2535428651954128",
    whitelist: "ProtocolPav",
    data_until: "2026-12-26",
    computed_at: "2026-12-27T09:14:00Z",
    version: 1,
    view: {},
    hidden: [],
    title: {
        key: "lantern_bearer",
        name: "Moonwatcher",
        reason: "Spent 61% of your playtime under the moon, more than 96% of Everthorn",
        metric: "night_share",
        value: 0.61,
        percentile: 0.96,
        rarity: 4,
        players: 118,
    },
    banner: {
        base: "blue",
        name: "Moonrise",
        layers: [
            { slot: "field", pattern: "gradient", color: "black", reason: "413 hours in Everthorn" },
            { slot: "bend", pattern: "circle", color: "white", reason: "You mined 84,213 blocks" },
            { slot: "chief", pattern: "stripe_bottom", color: "black", reason: "142 quests completed" },
            { slot: "bordure", pattern: "triangles_bottom", color: "black", reason: "Your crew of 5" },
            { slot: "charge", pattern: "border", color: "black", reason: "Spent 61% of your playtime under the moon" },
        ],
    },
    data: {
        first_login: {
            time: "2026-01-01T00:07:42Z",
            first_action: { type: "mine", reference: "minecraft:oak_log", dimension: "overworld", coordinates: [212, 71, -1408] },
        },
        playtime: {
            total_seconds: 1_486_800,
            days_played: 258,
            days_missed: 101,
            sessions: 611,
            daily_seconds: daily(),
            hourly_seconds_utc: hourly(),
            night_share: 0.61,
            longest_session: { start: "2026-07-18T13:02:00Z", seconds: 41_400 },
            average_session_seconds: 2433,
            percentile: 0.93,
        },
        mining: {
            blocks_mined: 84_213,
            deepest_y: -59,
            percentile: 0.88,
            top_blocks: [
                { reference: "minecraft:stone", count: 31_204 },
                { reference: "minecraft:deepslate", count: 22_871 },
                { reference: "minecraft:dirt", count: 8_402 },
                { reference: "minecraft:netherrack", count: 6_115 },
                { reference: "minecraft:tuff", count: 3_380 },
            ],
            ores: [
                { reference: "minecraft:deepslate_diamond_ore", count: 214 },
                { reference: "minecraft:iron_ore", count: 1_822 },
                { reference: "minecraft:ancient_debris", count: 37 },
                { reference: "minecraft:emerald_ore", count: 9 },
            ],
            depth_bands: [
                { from_y: 64, to_y: 320, count: 12_400 },
                { from_y: 0, to_y: 64, count: 39_212 },
                { from_y: -64, to_y: 0, count: 32_601 },
            ],
        },
        building: {
            blocks_placed: 52_904,
            percentile: 0.9,
            palette: [
                { reference: "minecraft:spruce_planks", count: 9_210 },
                { reference: "minecraft:deepslate_bricks", count: 7_644 },
                { reference: "minecraft:stone_bricks", count: 6_120 },
                { reference: "minecraft:dark_oak_log", count: 4_031 },
                { reference: "minecraft:lantern", count: 1_208 },
                { reference: "minecraft:glass_pane", count: 1_102 },
                { reference: "minecraft:mud_bricks", count: 980 },
                { reference: "minecraft:moss_block", count: 744 },
            ],
        },
        main_hand: {
            top: [
                { item: "minecraft:netherite_pickaxe", count: 61_002, share: 0.41 },
                { item: "minecraft:spruce_planks", count: 9_210, share: 0.06 },
                { item: "minecraft:netherite_sword", count: 4_480, share: 0.03 },
            ],
        },
        bestiary: {
            kills: 3_418,
            percentile: 0.8,
            mobs: [
                { mob: "minecraft:zombie", count: 1_204 },
                { mob: "minecraft:skeleton", count: 911 },
                { mob: "minecraft:creeper", count: 402 },
                { mob: "minecraft:spider", count: 388 },
                { mob: "minecraft:enderman", count: 207 },
                { mob: "minecraft:piglin", count: 140 },
                { mob: "minecraft:witch", count: 33 },
                { mob: "minecraft:warden", count: 1 },
            ],
            rarest_kill: { mob: "minecraft:warden", players: 3 },
        },
        deaths: {
            deaths: 47,
            percentile: 0.55,
            causes: [
                { cause: "fall", count: 14 },
                { cause: "zombie", count: 9 },
                { cause: "lava", count: 7 },
                { cause: "creeper", count: 6 },
                { cause: "drowning", count: 4 },
            ],
            nemesis: { cause: "minecraft:zombie", count: 9 },
            worst_day: { date: "2026-03-14", count: 6 },
        },
        dimensions: { overworld: 1_181_000, nether: 241_300, the_end: 64_500 },
        territory: {
            chunks: 1_942,
            percentile: 0.86,
            home_chunk: { x: 13, z: -88 },
            furthest: { x: 412, z: -1_903, distance: 31_160 },
            heatmap: Array.from({ length: 120 }, (_, i) => ({
                x: 13 + Math.round(Math.sin(i * 1.7) * (i / 6)),
                z: -88 + Math.round(Math.cos(i * 2.3) * (i / 5)),
                count: Math.max(1, Math.round(400 / (1 + i / 8))),
            })),
        },
        quests: {
            completed: 31,
            dailies: 111,
            longest_daily_streak: 23,
            percentile: 0.91,
            first: { quest_id: 7, title: "Timber!", completed_at: "2026-01-02T18:20:00Z" },
        },
        crew: {
            duo: { thorny_id: 51, gamertag: "Ondrejko", overlap_seconds: 612_000 },
            crew: [
                { thorny_id: 51, gamertag: "Ondrejko", overlap_seconds: 612_000 },
                { thorny_id: 77, gamertag: "Kitty Tamer", overlap_seconds: 401_000 },
                { thorny_id: 63, gamertag: "Viossa", overlap_seconds: 302_400 },
                { thorny_id: 12, gamertag: "Blackfeathers", overlap_seconds: 211_000 },
                { thorny_id: 90, gamertag: "Larkspur", overlap_seconds: 150_200 },
            ],
        },
        projects: { joined: 4, created: 2, pins: 11, names: ["Thornhold", "The Lantern Market", "Deepslate Archive"] },
    },
};

const FIXTURE_SERVER: RollbackServerOut = {
    year: 2026,
    data_until: "2026-12-26",
    players: 118,
    totals: {
        playtime_seconds: 52_380_000,
        blocks_mined: 4_812_330,
        blocks_placed: 3_114_908,
        kills: 241_870,
        deaths: 6_204,
        quests_completed: 4_902,
        projects_created: 61,
    },
    busiest_day: { date: "2026-08-02", players: 47 },
    top_death_cause: { cause: "fall", count: 1_408 },
    titles: [
        { key: "deepslate_warden", count: 14 },
        { key: "thornwright", count: 19 },
        { key: "lantern_bearer", count: 4 },
        { key: "cartographer", count: 11 },
        { key: "ember_walker", count: 9 },
        { key: "voidtouched", count: 3 },
        { key: "questsworn", count: 16 },
        { key: "hearthkeeper", count: 22 },
        { key: "bladesong", count: 8 },
        { key: "respawner", count: 12 },
    ],
    hall: [
        { thorny_id: 51, gamertag: "Ondrejko", title_key: "deepslate_warden", banner: { base: "gray", name: "Diamond Vein", layers: [{ slot: "field", pattern: "bricks", color: "black", reason: "" }, { slot: "bend", pattern: "gradient", color: "black", reason: "" }, { slot: "chief", pattern: "rhombus", color: "light_blue", reason: "" }, { slot: "bordure", pattern: "circle", color: "white", reason: "" }, { slot: "charge", pattern: "border", color: "black", reason: "" }] } },
        { thorny_id: 77, gamertag: "Kitty Tamer", title_key: "hearthkeeper", banner: { base: "black", name: "Hourglass", layers: [{ slot: "field", pattern: "triangle_top", color: "yellow", reason: "" }, { slot: "bend", pattern: "triangle_bottom", color: "yellow", reason: "" }, { slot: "chief", pattern: "stripe_top", color: "brown", reason: "" }, { slot: "bordure", pattern: "stripe_bottom", color: "brown", reason: "" }, { slot: "charge", pattern: "border", color: "brown", reason: "" }] } },
        { thorny_id: 63, gamertag: "Viossa", title_key: "cartographer", banner: { base: "white", name: "Compass Rose", layers: [{ slot: "field", pattern: "cross", color: "light_gray", reason: "" }, { slot: "bend", pattern: "straight_cross", color: "black", reason: "" }, { slot: "chief", pattern: "rhombus", color: "red", reason: "" }, { slot: "bordure", pattern: "circle", color: "white", reason: "" }, { slot: "charge", pattern: "border", color: "brown", reason: "" }] } },
        { thorny_id: 12, gamertag: "Blackfeathers", title_key: "bladesong", banner: { base: "black", name: "Mob Bane", layers: [{ slot: "field", pattern: "gradient_up", color: "red", reason: "" }, { slot: "bend", pattern: "skull", color: "white", reason: "" }, { slot: "chief", pattern: "triangles_top", color: "black", reason: "" }, { slot: "charge", pattern: "border", color: "black", reason: "" }] } },
    ],
};

export { FIXTURE_ROLLBACK, FIXTURE_SERVER };
