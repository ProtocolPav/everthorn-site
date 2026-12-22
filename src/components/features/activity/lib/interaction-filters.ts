import type { InteractionOut, ListInteractionsV1GuildsMeInteractionsGetParams } from "@/api/nexuscore/model";

export type InteractionType = InteractionOut["type"];

/** What the Activity log's Interactions tab is filtered by. Empty means "any". */
export interface InteractionFilters {
    /** Block, mob or event id; `%` is a wildcard. */
    search: string;
    types: InteractionType[];
    dimensions: string[];
    thornyIds: number[];
    /** One corner of the area, as typed: "" for an empty box. */
    from: [string, string, string];
    /** The other corner. */
    to: [string, string, string];
    /** A window back from now; when set, `after` and `before` are ignored. */
    since: TimePreset | "";
    /** ISO times, for a custom window. */
    after: string;
    before: string;
}

/** Quick time windows, counted back from when the filter is applied. */
export const TIME_PRESETS = {
    "1h": { label: "Last hour", ms: 3_600_000 },
    "24h": { label: "Last 24 hours", ms: 86_400_000 },
    "7d": { label: "Last 7 days", ms: 7 * 86_400_000 },
    "30d": { label: "Last 30 days", ms: 30 * 86_400_000 },
} as const;

export type TimePreset = keyof typeof TIME_PRESETS;

function isTimePreset(value: unknown): value is TimePreset {
    return typeof value === "string" && value in TIME_PRESETS;
}

export const EMPTY_INTERACTION_FILTERS: InteractionFilters = {
    search: "",
    types: [],
    dimensions: [],
    thornyIds: [],
    from: ["", "", ""],
    to: ["", "", ""],
    since: "",
    after: "",
    before: "",
};

/** Three numbers, or null while any box is empty or not a number. */
export function parseCorner(corner: [string, string, string]): [number, number, number] | null {
    if (corner.some((value) => value.trim() === "")) return null;
    const numbers = corner.map(Number);
    return numbers.every(Number.isFinite) ? (numbers as [number, number, number]) : null;
}

/** The whole height of the world. */
const WORLD_BOTTOM = -64;
const WORLD_TOP = 320;

/** The area as seen from above, or null while there isn't one. */
export function areaBox(filters: InteractionFilters): { west: number; north: number; east: number; south: number } | null {
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    if (!from || !to) return null;
    return {
        west: Math.min(from[0], to[0]),
        north: Math.min(from[2], to[2]),
        east: Math.max(from[0], to[0]),
        south: Math.max(from[2], to[2]),
    };
}

/** The filters for an area drawn in a dimension. It keeps a height that was typed, else it's as high as the world. */
export function withAreaBox(filters: InteractionFilters, box: ReturnType<typeof areaBox>, dimension: string): Partial<InteractionFilters> {
    if (!box) return { from: EMPTY_INTERACTION_FILTERS.from, to: EMPTY_INTERACTION_FILTERS.to };
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    const [bottom, top] = from && to ? [Math.min(from[1], to[1]), Math.max(from[1], to[1])] : [WORLD_BOTTOM, WORLD_TOP];
    return {
        from: [`${box.west}`, `${bottom}`, `${box.north}`],
        to: [`${box.east}`, `${top}`, `${box.south}`],
        dimensions: [dimension],
    };
}

/** "-20, -5 → 40, 60", with the heights only where they matter. */
export function areaLabel(filters: InteractionFilters): string | undefined {
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    if (!from || !to) return undefined;
    const isFullHeight = Math.min(from[1], to[1]) <= WORLD_BOTTOM && Math.max(from[1], to[1]) >= WORLD_TOP;
    const write = (corner: number[]) => (isFullHeight ? [corner[0], corner[2]] : corner).join(", ");
    return `${write(from)} → ${write(to)}`;
}

/** The request params for a set of filters. Leaves out anything empty. */
export function toInteractionParams(
    filters: InteractionFilters,
    pageSize: number,
    now: number = Date.now(),
): ListInteractionsV1GuildsMeInteractionsGetParams {
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    const search = filters.search.trim();
    return {
        page_size: pageSize,
        ...(search && { references: [search] }),
        ...(filters.types.length > 0 && { interaction_types: filters.types }),
        ...(filters.dimensions.length > 0 && { dimensions: filters.dimensions }),
        ...(filters.thornyIds.length > 0 && { thorny_ids: filters.thornyIds }),
        // The API wants both corners or neither, and finds nothing unless the first is the lowest on every axis.
        ...(from &&
            to && {
                coordinates: from.map((value, axis) => Math.min(value, to[axis])),
                coordinates_end: from.map((value, axis) => Math.max(value, to[axis])),
            }),
        ...(filters.since
            ? // Rounded to the minute so the same window reuses its cached pages.
              { time_start: new Date(Math.floor((now - TIME_PRESETS[filters.since].ms) / 60_000) * 60_000).toISOString() }
            : {
                  ...(filters.after && { time_start: filters.after }),
                  ...(filters.before && { time_end: filters.before }),
              }),
    };
}

/** Interactions in API order, keeping the first copy of each when pages overlap. */
export function dedupeInteractions<T extends { interaction_id: number }>(rows: T[]): T[] {
    const seen = new Set<number>();
    return rows.filter((row) => (seen.has(row.interaction_id) ? false : (seen.add(row.interaction_id), true)));
}

/** Which of the filters behind "More filters" are set: players, area and time. */
export function countMoreFilters(filters: InteractionFilters): number {
    return (
        (filters.thornyIds.length > 0 ? 1 : 0) +
        (parseCorner(filters.from) && parseCorner(filters.to) ? 1 : 0) +
        (filters.since || filters.after || filters.before ? 1 : 0)
    );
}

export function hasInteractionFilters(filters: InteractionFilters): boolean {
    return (
        filters.search.trim() !== "" ||
        filters.types.length > 0 ||
        filters.dimensions.length > 0 ||
        countMoreFilters(filters) > 0
    );
}

/** "Today", "Yesterday" or the weekday and date, for day headings in local time. */
export function dayHeading(date: Date, now: Date = new Date()): string {
    const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
    const days = Math.round((start(now) - start(date)) / 86_400_000);
    const label = date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    if (days === 0) return `Today · ${label}`;
    if (days === 1) return `Yesterday · ${label}`;
    return label;
}

/** Splits a newest-first list into runs that share a local day. */
export function groupByDay<T extends { time: string }>(newestFirst: T[]): { key: string; date: Date; items: T[] }[] {
    const groups: { key: string; date: Date; items: T[] }[] = [];
    for (const item of newestFirst) {
        const date = new Date(item.time);
        const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
        const last = groups[groups.length - 1];
        if (last && last.key === key) last.items.push(item);
        else groups.push({ key, date, items: [item] });
    }
    return groups;
}

/* ---- URL ---------------------------------------------------------------- */

/** The filters as short search params, leaving out anything empty, so a filtered view can be shared. */
export interface InteractionSearch {
    q?: string;
    action?: InteractionType[];
    dim?: string[];
    player?: number[];
    from?: string;
    to?: string;
    since?: TimePreset;
    after?: string;
    before?: string;
}

const TYPES: InteractionType[] = ["kill", "mine", "place", "use", "die", "scriptevent"];

function corner(value: string | undefined): [string, string, string] {
    const parts = (value ?? "").split(",");
    return parts.length === 3 ? [parts[0], parts[1], parts[2]] : ["", "", ""];
}

export function filtersFromSearch(search: InteractionSearch): InteractionFilters {
    return {
        search: search.q ?? "",
        types: (search.action ?? []).filter((type) => TYPES.includes(type)),
        dimensions: search.dim ?? [],
        thornyIds: (search.player ?? []).filter(Number.isFinite),
        from: corner(search.from),
        to: corner(search.to),
        since: isTimePreset(search.since) ? search.since : "",
        after: search.after ?? "",
        before: search.before ?? "",
    };
}

export function searchFromFilters(filters: InteractionFilters): InteractionSearch {
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    const search = filters.search.trim();
    return {
        q: search || undefined,
        action: filters.types.length > 0 ? filters.types : undefined,
        dim: filters.dimensions.length > 0 ? filters.dimensions : undefined,
        player: filters.thornyIds.length > 0 ? filters.thornyIds : undefined,
        // Half an area isn't a filter; it stays in the editor until both corners are set.
        from: from && to ? from.join(",") : undefined,
        to: from && to ? to.join(",") : undefined,
        since: filters.since || undefined,
        after: !filters.since && filters.after ? filters.after : undefined,
        before: !filters.since && filters.before ? filters.before : undefined,
    };
}
