import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { ArrowClockwiseIcon, MagnifyingGlassIcon, PulseIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import {
    useListInteractionsV1GuildsMeInteractionsGet,
    useListInteractionsV1GuildsMeInteractionsGetInfinite,
} from "@/api/nexuscore/guilds/guilds.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { LiveToggle } from "@/components/admin/feed-row.tsx";
import { RangeTabs, type RangeOption } from "@/components/admin/range-tabs.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { InteractionFilterBar, activeFilters } from "@/components/features/activity/interaction-filters.tsx";
import { InteractionsMap } from "@/components/features/activity/interactions-map.tsx";
import { InteractionHeader, InteractionRow } from "@/components/features/activity/interaction-row.tsx";
import { useGuildUsers } from "@/hooks/use-guild-users.ts";
import { useUrlSearchText } from "@/hooks/use-url-search-text.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useNow } from "@/hooks/use-now.ts";
import { useOnlinePlayers } from "@/hooks/use-players.ts";
import { isDimension } from "@/lib/dimensions.ts";
import {
    dayHeading,
    groupByDay,
    hasInteractionFilters,
    TIME_PRESETS,
    dedupeInteractions,
    toInteractionParams,
    type InteractionFilters,
} from "@/components/features/activity/lib/interaction-filters.ts";

const PAGE_SIZE = 40;
/** The map shows them all at once. */
const MAP_PAGE_SIZE = 1000;
/** A row from the last two minutes gets the lighter background and a green dot. */
const FRESH_MS = 2 * 60_000;

export type InteractionsView = "list" | "map";

const VIEWS: RangeOption<InteractionsView>[] = [
    { value: "list", label: "List" },
    { value: "map", label: "Map" },
];

/**
 * Every block mined or placed, mob killed, item used, death and script event,
 * newest first, grouped by day. Live by default, refreshing every 10 seconds.
 */
interface InteractionsLogProps {
    /** The filters, kept in the page URL by the route. */
    filters: InteractionFilters;
    onFiltersChange: (filters: InteractionFilters) => void;
    view: InteractionsView;
    onViewChange: (view: InteractionsView) => void;
}

function InteractionsLog({ filters, onFiltersChange, view, onViewChange }: InteractionsLogProps) {
    const isMap = view === "map";
    const pageSize = isMap ? MAP_PAGE_SIZE : PAGE_SIZE;
    const [drawing, setDrawing] = useState(false);
    const [paused, setPaused] = useState(false);
    const [searchText, setSearchText] = useUrlSearchText(filters.search, (search) => onFiltersChange({ ...filters, search }));

    const params = useMemo(() => toInteractionParams(filters, pageSize), [filters, pageSize]);
    const filtered = hasInteractionFilters(filters);
    // Ticks every 10 seconds: moves "last hour" style windows along and ages the fresh dot.
    const now = useNow(10_000);

    // The list you scroll through. It isn't polled: refetching every loaded page each tick would
    // cost one request per page.
    const { data, isPending, isError, error, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData } =
        useListInteractionsV1GuildsMeInteractionsGetInfinite(params, {
            query: {
                initialPageParam: 1,
                getNextPageParam: (lastPage: InteractionOut[], allPages: InteractionOut[][]) =>
                    lastPage.length < pageSize ? undefined : allPages.length + 1,
                // The map keeps its marks until the new ones are there
                placeholderData: isMap ? keepPreviousData : undefined,
            },
        });
    // Live: only the newest page is polled, and its rows go on top of the list.
    const liveParams = useMemo(() => toInteractionParams(filters, PAGE_SIZE, now), [filters, now]);
    const live = useListInteractionsV1GuildsMeInteractionsGet(liveParams, {
        query: { enabled: !paused && !isPending, refetchInterval: paused ? false : 10_000, placeholderData: keepPreviousData },
    });

    const { data: users } = useGuildUsers();
    const { ids: onlineIds } = useOnlinePlayers();
    const players = useMemo(() => new Map((users ?? []).map((user) => [user.thorny_id, playerFromUser(user)])), [users]);
    const playerOf = (thornyId: number) => players.get(thornyId);

    // Pages are numbered, so rows that arrive while you read push older ones onto the next page:
    // keep one copy of each. A time window drops rows that have slid out of it.
    const windowStart = filters.since ? now - TIME_PRESETS[filters.since].ms : null;
    const interactions = useMemo(() => {
        const rows = dedupeInteractions([...(paused ? [] : (live.data ?? [])), ...(data?.pages.flat() ?? [])]);
        return windowStart === null ? rows : rows.filter((row) => new Date(row.time).getTime() >= windowStart);
    }, [data, live.data, paused, windowStart]);
    const days = useMemo(() => groupByDay(interactions), [interactions]);
    const sentinelRef = useInfiniteScroll(Boolean(hasNextPage) && !isFetchingNextPage, () => void fetchNextPage(), interactions.length);
    function change(updates: Partial<InteractionFilters>) {
        if ("search" in updates) setSearchText(updates.search ?? "", true);
        onFiltersChange({ ...filters, ...updates });
    }

    function filterBy(interaction: InteractionOut, by: "player" | "reference" | "dimension") {
        if (by === "player" && !filters.thornyIds.includes(interaction.thorny_id)) change({ thornyIds: [...filters.thornyIds, interaction.thorny_id] });
        if (by === "reference") change({ search: interaction.reference });
        // Only the three dimensions the Dimension pill knows; anything else couldn't be shown or removed there.
        if (by === "dimension" && isDimension(interaction.dimension)) change({ dimensions: [interaction.dimension] });
    }

    // Day headings stick just under the controls, whose height changes as filters wrap.
    const controlsRef = useRef<HTMLDivElement>(null);
    const [controlsHeight, setControlsHeight] = useState(0);
    useEffect(() => {
        const element = controlsRef.current;
        if (!element) return;
        const observer = new ResizeObserver(() => setControlsHeight(element.offsetHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div data-slot="interactions-log" className="@container flex flex-col gap-3 pt-1">
            {/* Stays at the top while the list scrolls, so search, filters and Live are always in reach. */}
            <div ref={controlsRef} data-slot="interactions-controls" className="sticky top-0 z-30 -mx-2 -mt-1 flex flex-col gap-3 bg-card px-2 pt-1 pb-2">
                <InteractionFilterBar
                    filters={filters}
                    searchText={searchText}
                    onSearchTextChange={setSearchText}
                    onChange={change}
                    playerOf={playerOf}
                    loading={isFetching && !isFetchingNextPage}
                    onDrawArea={() => {
                        onViewChange("map");
                        setDrawing(true);
                    }}
                    end={
                        <>
                            <RangeTabs
                                label="View"
                                options={VIEWS}
                                value={view}
                                onValueChange={(next) => {
                                    setDrawing(false);
                                    onViewChange(next);
                                }}
                            />
                            <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                <b className="text-sm text-foreground">{interactions.length}</b>{" "}
                                {hasNextPage ? "loaded" : interactions.length === 1 ? "result" : "results"}
                            </span>
                            {isMap && hasNextPage && (
                                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>
                                    {isFetchingNextPage ? "Loading…" : "Load older"}
                                </Button>
                            )}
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
                {!isMap && interactions.length > 0 && !isError && <InteractionHeader />}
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
            ) : isMap ? (
                <InteractionsMap
                    filters={filters}
                    onChange={change}
                    interactions={interactions}
                    playerOf={playerOf}
                    loading={isPending || isPlaceholderData}
                    drawing={drawing}
                    onDrawingChange={setDrawing}
                    controlsHeight={controlsHeight}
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
                            {/* Sticks under the controls until the next day pushes it away, so you always know which day you're in. */}
                            <h3
                                style={{ top: Math.max(0, controlsHeight - 4) }}
                                className="sticky z-20 -mx-2 flex items-center gap-3 bg-card px-5 pt-2 pb-1.5 font-sans text-xs font-bold tracking-wider text-muted-foreground uppercase"
                            >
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
