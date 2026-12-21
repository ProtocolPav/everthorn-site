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
    /** ISO times. */
    after: string;
    before: string;
}

export const EMPTY_INTERACTION_FILTERS: InteractionFilters = {
    search: "",
    types: [],
    dimensions: [],
    thornyIds: [],
    from: ["", "", ""],
    to: ["", "", ""],
    after: "",
    before: "",
};

/** Three numbers, or null while any box is empty or not a number. */
export function parseCorner(corner: [string, string, string]): [number, number, number] | null {
    if (corner.some((value) => value.trim() === "")) return null;
    const numbers = corner.map(Number);
    return numbers.every(Number.isFinite) ? (numbers as [number, number, number]) : null;
}

/** The request params for a set of filters. Leaves out anything empty. */
export function toInteractionParams(filters: InteractionFilters, pageSize: number): ListInteractionsV1GuildsMeInteractionsGetParams {
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    const search = filters.search.trim();
    return {
        page_size: pageSize,
        ...(search && { references: [search] }),
        ...(filters.types.length > 0 && { interaction_types: filters.types }),
        ...(filters.dimensions.length > 0 && { dimensions: filters.dimensions }),
        ...(filters.thornyIds.length > 0 && { thorny_ids: filters.thornyIds }),
        // The API wants both corners, or neither.
        ...(from && to && { coordinates: from, coordinates_end: to }),
        ...(filters.after && { time_start: filters.after }),
        ...(filters.before && { time_end: filters.before }),
    };
}

/** Which of the filters behind "More filters" are set: players, area and time. */
export function countMoreFilters(filters: InteractionFilters): number {
    return (
        (filters.thornyIds.length > 0 ? 1 : 0) +
        (parseCorner(filters.from) && parseCorner(filters.to) ? 1 : 0) +
        (filters.after || filters.before ? 1 : 0)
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
