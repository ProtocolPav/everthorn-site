import { TIME_PRESETS, type InteractionFilters } from "@/components/features/activity/lib/interaction-filters.ts";

/** What the Activity log's Console commands tab is filtered by. Empty means "any". */
export type CommandFilters = Pick<InteractionFilters, "search" | "thornyIds" | "since" | "after" | "before">;

export const EMPTY_COMMAND_FILTERS: CommandFilters = { search: "", thornyIds: [], since: "", after: "", before: "" };

/** What the log is asked for. */
export interface CommandParams {
    search?: string;
    thorny_ids?: number[];
    after?: string;
    before?: string;
}

/** The request params for a set of filters. Leaves out anything empty. */
export function toCommandParams(filters: CommandFilters, now: number = Date.now()): CommandParams {
    const search = filters.search.trim();
    const after = filters.since ? new Date(now - TIME_PRESETS[filters.since].ms).toISOString() : filters.after;
    const before = filters.since ? "" : filters.before;
    return {
        ...(search && { search }),
        ...(filters.thornyIds.length > 0 && { thorny_ids: filters.thornyIds }),
        ...(after && { after }),
        ...(before && { before }),
    };
}

export function hasCommandFilters(filters: CommandFilters): boolean {
    return Object.keys(toCommandParams(filters)).length > 0;
}
