import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowClockwiseIcon, MagnifyingGlassIcon, TerminalWindowIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { ComingSoonBanner } from "@/components/admin/coming-soon.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { ClearFiltersButton, FilterBar, FilterCount, FilterSearch } from "@/components/admin/filter-bar.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { CommandHeader, CommandRow } from "@/components/features/activity/command-row.tsx";
import { PlayersPill, TimePill } from "@/components/features/activity/interaction-filters.tsx";
import {
    EMPTY_COMMAND_FILTERS,
    hasCommandFilters,
    toCommandParams,
    type CommandFilters,
    type CommandParams,
} from "@/components/features/activity/lib/command-filters.ts";
import { dayHeading, groupByDay } from "@/components/features/activity/lib/interaction-filters.ts";
import { listConsoleCommands } from "@/components/features/activity/server/console-commands.ts";
import { useGuildUsers } from "@/hooks/use-guild-users.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useUrlSearchText } from "@/hooks/use-url-search-text.ts";

interface CommandsLogProps {
    /** The filters, kept in the page URL by the route. */
    filters: CommandFilters;
    onFiltersChange: (filters: CommandFilters) => void;
}

/**
 * Every command sent through the web console, newest first, grouped by day.
 * Read only, and temporary: it moves into the Activity log's own timeline later.
 */
function CommandsLog({ filters, onFiltersChange }: CommandsLogProps) {
    const [openPill, setOpenPill] = useState<string | null>(null);
    const [searchText, setSearchText] = useUrlSearchText(filters.search, (search) => onFiltersChange({ ...filters, search }));
    const filtered = hasCommandFilters(filters);

    const { data, isPending, isError, error, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
        queryKey: ["console-commands", filters],
        // Later pages keep the first one's time window, because their cursor only fits that
        queryFn: async ({ pageParam }) => {
            const params = pageParam?.params ?? toCommandParams(filters);
            const page = await listConsoleCommands({ data: { ...params, cursor: pageParam?.cursor } });
            return { ...page, params };
        },
        initialPageParam: null as { cursor: string; params: CommandParams } | null,
        getNextPageParam: (last) => (last.next_cursor ? { cursor: last.next_cursor, params: last.params } : undefined),
    });

    const { data: users } = useGuildUsers();
    const players = useMemo(() => new Map((users ?? []).map((user) => [user.thorny_id, playerFromUser(user)])), [users]);
    const entries = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);
    const sentinelRef = useInfiniteScroll(Boolean(hasNextPage) && !isFetchingNextPage, () => void fetchNextPage(), entries.length);

    function change(updates: Partial<CommandFilters>) {
        if ("search" in updates) setSearchText(updates.search ?? "", true);
        onFiltersChange({ ...filters, ...updates });
    }

    const pill = (key: string) => ({ open: openPill === key, onOpenChange: (open: boolean) => setOpenPill(open ? key : null) });
    const refreshing = isFetching && !isFetchingNextPage;

    return (
        <div data-slot="commands-log" className="@container flex flex-col gap-3 pt-1">
            <ComingSoonBanner
                title="This page is temporary"
                description="Commands from the web console will join the rest of the Activity log later. Everything recorded here is kept."
            />

            <FilterBar
                end={
                    <>
                        {filtered && <ClearFiltersButton onClear={() => change(EMPTY_COMMAND_FILTERS)} />}
                        {data && <FilterCount total={data.pages[0].total} noun={data.pages[0].total === 1 ? "command" : "commands"} />}
                        <Button variant="ghost" size="icon" className="size-8" aria-label="Refresh" onClick={() => refetch()} disabled={isFetching}>
                            <ArrowClockwiseIcon className={refreshing ? "animate-spin" : undefined} />
                        </Button>
                    </>
                }
            >
                <FilterSearch value={searchText} onChange={setSearchText} placeholder="Search commands…" loading={refreshing} />
                <PlayersPill filters={filters} onChange={change} playerOf={(id) => players.get(id)} {...pill("players")} />
                <TimePill filters={filters} onChange={change} {...pill("time")} />
            </FilterBar>

            {isError ? (
                <EmptyState
                    icon={<WarningCircleIcon />}
                    title="Couldn't load the console commands"
                    description={error.message}
                    action={
                        <Button size="sm" variant="outline" onClick={() => refetch()}>
                            Try again
                        </Button>
                    }
                />
            ) : isPending ? (
                <div className="flex flex-col gap-1.5">
                    {Array.from({ length: 8 }, (_, index) => (
                        <Skeleton key={index} className="h-14 rounded-xl" />
                    ))}
                </div>
            ) : entries.length === 0 ? (
                <EmptyState
                    icon={filtered ? <MagnifyingGlassIcon /> : <TerminalWindowIcon />}
                    title={filtered ? "Nothing matches" : "No commands yet"}
                    description={filtered ? "Remove a filter to widen the search." : "Commands sent from the server console show up here."}
                />
            ) : (
                <div className="flex flex-col gap-1.5">
                    <CommandHeader />
                    {groupByDay(entries).map((day) => (
                        <section key={day.key} className="flex flex-col gap-1.5">
                            <h3 className="px-3 pt-2 font-sans text-xs font-bold tracking-wider text-muted-foreground uppercase">{dayHeading(day.date)}</h3>
                            {day.items.map((entry) => (
                                <CommandRow
                                    key={entry.id}
                                    entry={entry}
                                    player={entry.thorny_id === null ? undefined : players.get(entry.thorny_id)}
                                    onFilterPlayer={(thornyId) => change({ thornyIds: [thornyId] })}
                                />
                            ))}
                        </section>
                    ))}
                    <div ref={sentinelRef} className="px-3 pt-1 pb-2 text-xs text-muted-foreground">
                        {isFetchingNextPage ? "Loading more…" : hasNextPage ? "More load as you scroll" : "All caught up"}
                    </div>
                </div>
            )}
        </div>
    );
}

export { CommandsLog };
