// Rollback 2026 shapes, mirroring NexusCore's src/models/rollback.py.

export type RollbackStatus = "queued" | "computing" | "ready" | "failed";

export type TitleKey =
    | "deepslate_warden"
    | "thornwright"
    | "lantern_bearer"
    | "cartographer"
    | "ember_walker"
    | "voidtouched"
    | "questsworn"
    | "hearthkeeper"
    | "bladesong"
    | "respawner"
    /** Nothing on record this year. */
    | "fresh_spawn";

export type DyeColorName =
    | "white" | "orange" | "magenta" | "light_blue" | "yellow" | "lime" | "pink" | "gray"
    | "light_gray" | "cyan" | "purple" | "blue" | "brown" | "green" | "red" | "black";

export type BannerSlot = "field" | "bend" | "chief" | "bordure" | "accent" | "charge";

/** Slide keys NexusCore can mark as hidden when there's too little data. */
export type HideableSlide = "bestiary" | "dimensions" | "crew" | "quests" | "projects";

export interface RollbackStatusOut {
    status: RollbackStatus;
    position: number;
    progress: number;
    error?: string | null;
}

export interface RollbackViewOut {
    opened_at?: string | null;
    completed_at?: string | null;
    shared_at?: string | null;
}

export interface ReferenceCount {
    reference: string;
    count: number;
}

export interface TitleOut {
    key: TitleKey;
    name: string;
    reason: string;
    metric: string;
    value: number;
    percentile: number;
    rarity: number;
    players: number;
}

export interface BannerLayerOut {
    slot: BannerSlot;
    pattern: string;
    color: DyeColorName;
    reason: string;
}

export interface BannerOut {
    base: DyeColorName;
    /** The design's name, e.g. "Moonrise". */
    name?: string | null;
    layers: BannerLayerOut[];
}

export interface FirstActionOut {
    type: "mine" | "place" | "use" | "kill";
    reference: string;
    dimension: string;
    coordinates?: number[] | null;
}

export interface PlaytimeOut {
    total_seconds: number;
    days_played: number;
    days_missed: number;
    sessions: number;
    daily_seconds: Record<string, number>;
    hourly_seconds_utc: number[];
    night_share: number;
    longest_session?: { start: string; seconds: number } | null;
    average_session_seconds: number;
    percentile: number;
}

export interface MiningOut {
    blocks_mined: number;
    deepest_y?: number | null;
    percentile: number;
    top_blocks: ReferenceCount[];
    ores: ReferenceCount[];
    depth_bands: { from_y: number; to_y: number; count: number }[];
}

export interface BuildingOut {
    blocks_placed: number;
    percentile: number;
    palette: ReferenceCount[];
}

export interface MainHandOut {
    top: { item: string; count: number; share: number }[];
}

export interface BestiaryOut {
    kills: number;
    percentile: number;
    mobs: { mob: string; count: number }[];
    rarest_kill?: { mob: string; players: number } | null;
}

export interface CauseCount {
    cause: string;
    count: number;
    /** Set when the cause is another player, for their head. */
    xuid?: string | null;
}

export interface DeathsOut {
    deaths: number;
    percentile: number;
    causes: CauseCount[];
    nemesis?: CauseCount | null;
    worst_day?: { date: string; count: number } | null;
}

export interface DimensionsOut {
    overworld: number;
    nether: number;
    the_end: number;
}

export interface TerritoryOut {
    chunks: number;
    percentile: number;
    home_chunk?: { x: number; z: number } | null;
    furthest?: { x: number; z: number; distance: number } | null;
    heatmap: { x: number; z: number; count: number }[];
}

export interface QuestsOut {
    completed: number;
    dailies: number;
    longest_daily_streak: number;
    percentile: number;
    first?: { quest_id: number; title: string; completed_at: string } | null;
}

export interface CrewMateOut {
    thorny_id: number;
    gamertag?: string | null;
    xuid?: string | null;
    overlap_seconds: number;
}

export interface CrewOut {
    duo?: CrewMateOut | null;
    crew: CrewMateOut[];
}

export interface ProjectsOut {
    joined: number;
    created: number;
    pins: number;
    names: string[];
}

export interface RollbackDataOut {
    first_login: { time?: string | null; first_action?: FirstActionOut | null };
    playtime: PlaytimeOut;
    mining: MiningOut;
    building: BuildingOut;
    main_hand: MainHandOut;
    bestiary: BestiaryOut;
    deaths: DeathsOut;
    dimensions: DimensionsOut;
    territory: TerritoryOut;
    quests: QuestsOut;
    crew: CrewOut;
    projects: ProjectsOut;
}

export interface RollbackPlayerOut {
    year: number;
    thorny_id: number;
    gamertag?: string | null;
    whitelist?: string | null;
    data_until: string;
    computed_at: string;
    version: number;
    view: RollbackViewOut;
    title: TitleOut;
    banner: BannerOut;
    hidden: string[];
    data: RollbackDataOut;
}

export interface ServerTotals {
    playtime_seconds: number;
    blocks_mined: number;
    blocks_placed: number;
    kills: number;
    deaths: number;
    quests_completed: number;
    projects_created: number;
}

export interface HallEntryOut {
    thorny_id: number;
    gamertag?: string | null;
    title_key: TitleKey;
    banner: BannerOut;
}

export interface RollbackServerOut {
    year: number;
    data_until: string;
    players: number;
    totals: ServerTotals;
    busiest_day?: { date: string; players: number } | null;
    top_death_cause?: CauseCount | null;
    titles: { key: TitleKey; count: number }[];
    hall: HallEntryOut[];
}

/** What the site's server functions hand the Rollback page. */
export type RollbackResult<T> =
    | { state: "ready"; data: T }
    | { state: "pending"; status: RollbackStatusOut }
    | { state: "failed"; error: string | null }
    | { state: "signed-out" }
    | { state: "not-member" }
    | { state: "unavailable" }
    /** Before the opening date, for everyone but staff. */
    | { state: "not-open" };
