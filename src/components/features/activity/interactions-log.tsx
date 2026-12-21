import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowClockwiseIcon, MagnifyingGlassIcon, PulseIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import { useListInteractionsV1GuildsMeInteractionsGetInfinite } from "@/api/nexuscore/guilds/guilds.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { LiveToggle } from "@/components/admin/feed-row.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { InteractionFilterBar, activeFilters } from "@/components/features/activity/interaction-filters.tsx";
import { InteractionHeader, InteractionRow } from "@/components/features/activity/interaction-row.tsx";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { useGuildUsers } from "@/hooks/use-guild-users.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useOnlinePlayers } from "@/hooks/use-players.ts";
import {
    dayHeading,
    groupByDay,
    hasInteractionFilters,
    toInteractionParams,
    type InteractionFilters,
} from "@/lib/interaction-filters.ts";

const PAGE_SIZE = 40;
/** A row from the last two minutes gets the lighter background and a green dot. */
const FRESH_MS = 2 * 60_000;

/**
 * Every block mined or placed, mob killed, item used, death and script event,
 * newest first, grouped by day. Live by default, refreshing every 10 seconds.
 */
interface InteractionsLogProps {
    /** The filters, kept in the page URL by the route. */
    filters: InteractionFilters;
    onFiltersChange: (filters: InteractionFilters) => void;
}

function InteractionsLog({ filters, onFiltersChange }: InteractionsLogProps) {
    const [paused, setPaused] = useState(false);
    // The search box runs ahead of the URL while typing; it's written back after a pause.
    const [searchText, setSearchText] = useState(filters.search);
    const typed = useDebounce(searchText, 400);
    const pushed = useRef(filters.search.trim());
    useEffect(() => {
        if (typed.trim() === pushed.current) return;
        pushed.current = typed.trim();
        onFiltersChange({ ...filters, search: typed });
        // Only the typed text should trigger this.
    }, [typed]);
    useEffect(() => {
        // The URL changed some other way (Back, Clear all, a shared link): show it.
        if (filters.search.trim() !== pushed.current) {
            pushed.current = filters.search.trim();
            setSearchText(filters.search);
        }
    }, [filters.search]);

    const params = useMemo(() => toInteractionParams(filters, PAGE_SIZE), [filters]);
    const filtered = hasInteractionFilters(filters);

    const { data, isPending, isError, error, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useListInteractionsV1GuildsMeInteractionsGetInfinite(params, {
            query: {
                initialPageParam: 1,
                getNextPageParam: (lastPage: InteractionOut[], allPages: InteractionOut[][]) =>
                    lastPage.length < PAGE_SIZE ? undefined : allPages.length + 1,
                refetchInterval: paused ? false : 10_000,
            },
        });

    const { data: users } = useGuildUsers();
    const { ids: onlineIds } = useOnlinePlayers();
    const players = useMemo(() => new Map((users ?? []).map((user) => [user.thorny_id, playerFromUser(user)])), [users]);
    const playerOf = (thornyId: number) => players.get(thornyId);

    const interactions = useMemo(() => data?.pages.flat() ?? [], [data]);
    const days = useMemo(() => groupByDay(interactions), [interactions]);
    const sentinelRef = useInfiniteScroll(Boolean(hasNextPage) && !isFetchingNextPage, () => void fetchNextPage(), interactions.length);
    const now = Date.now();

    function change(updates: Partial<InteractionFilters>) {
        if ("search" in updates) {
            pushed.current = (updates.search ?? "").trim();
            setSearchText(updates.search ?? "");
        }
        onFiltersChange({ ...filters, ...updates });
    }

    function filterBy(interaction: InteractionOut, by: "player" | "reference" | "dimension") {
        if (by === "player" && !filters.thornyIds.includes(interaction.thorny_id)) change({ thornyIds: [...filters.thornyIds, interaction.thorny_id] });
        if (by === "reference") change({ search: interaction.reference });
        if (by === "dimension") change({ dimensions: [interaction.dimension] });
    }

    return (
        <div data-slot="interactions-log" className="@container flex flex-col gap-3 pt-1">
            {/* Stays at the top while the list scrolls, so search, filters and Live are always in reach. */}
            <div data-slot="interactions-controls" className="sticky top-0 z-30 -mx-2 -mt-1 flex flex-col gap-3 bg-card px-2 pt-1 pb-2">
                <InteractionFilterBar
                    filters={filters}
                    searchText={searchText}
                    onSearchTextChange={setSearchText}
                    onChange={change}
                    playerOf={playerOf}
                    loading={isFetching && !isFetchingNextPage}
                    end={
                        <>
                            <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                <b className="text-sm text-foreground">{interactions.length}</b>{" "}
                                {hasNextPage ? "loaded" : interactions.length === 1 ? "result" : "results"}
                            </span>
                            <LiveToggle paused={paused} onPausedChange={setPaused} />
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label="Refresh"
                                onClick={() => refetch()}
                                disabled={isFetching}
                            >
                                <ArrowClockwiseIcon className={isFetching ? "animate-spin" : undefined} />
                            </Button>
                        </>
                    }
                />
                {interactions.length > 0 && !isError && <InteractionHeader />}
            </div>

            {isError ? (
                <EmptyState
                    icon={<WarningCircleIcon />}
                    title="Couldn't load interactions"
                    description={error instanceof Error ? error.message : "Something went wrong."}
                    action={
                        <Button size="sm" variant="outline" onClick={() => refetch()}>
                            Try again
                        </Button>
                    }
                />
            ) : isPending ? (
                <div className="flex flex-col gap-1.5">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <Skeleton key={index} className="h-12 rounded-xl" />
                    ))}
                </div>
            ) : interactions.length === 0 ? (
                filtered ? (
                    <EmptyState
                        icon={<MagnifyingGlassIcon />}
                        title="Nothing matches"
                        description="Remove a filter to widen the search:"
                        action={
                            <div className="flex max-w-xl flex-wrap justify-center gap-1.5">
                                {activeFilters(filters, playerOf).map((filter) => (
                                    <Button key={filter.key} size="sm" variant="outline" className="font-normal" onClick={() => change(filter.clear)}>
                                        <XIcon />
                                        <span className="max-w-64 truncate">{filter.label}</span>
                                    </Button>
                                ))}
                            </div>
                        }
                    />
                ) : (
                    <EmptyState
                        icon={<PulseIcon />}
                        title="No interactions yet"
                        description="Blocks, mobs, deaths and script events show up here as they happen."
                    />
                )
            ) : (
                <div className="flex flex-col gap-1.5">
                    {days.map((day) => (
                        <section key={day.key} className="flex flex-col gap-1.5">
                            <h3 className="flex items-center gap-3 px-3 pt-2 font-sans text-xs font-bold tracking-wider text-muted-foreground uppercase">
                                {dayHeading(day.date)}
                                <span className="h-px flex-1 bg-border/60" aria-hidden="true" />
                            </h3>
                            {day.items.map((interaction) => (
                                <InteractionRow
                                    key={interaction.interaction_id}
                                    interaction={interaction}
                                    player={playerOf(interaction.thorny_id)}
                                    online={onlineIds.has(interaction.thorny_id)}
                                    fresh={now - new Date(interaction.time).getTime() < FRESH_MS}
                                    onFilter={(by) => filterBy(interaction, by)}
                                />
                            ))}
                        </section>
                    ))}
                    <div ref={sentinelRef} className="px-3 pt-1 pb-2 text-xs text-muted-foreground">
                        {isFetchingNextPage
                            ? "Loading more…"
                            : hasNextPage
                              ? `Showing ${interactions.length} · more load as you scroll`
                              : `All caught up · ${interactions.length} ${interactions.length === 1 ? "result" : "results"}`}
                    </div>
                </div>
            )}
        </div>
    );
}

export { InteractionsLog };
