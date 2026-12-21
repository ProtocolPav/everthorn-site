import { useMemo, useState } from "react";
import { ArrowClockwiseIcon, MagnifyingGlassIcon, PulseIcon, WarningCircleIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import { useListInteractionsV1GuildsMeInteractionsGetInfinite } from "@/api/nexuscore/guilds/guilds.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { LiveToggle } from "@/components/admin/feed-row.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { ActiveFilters, InteractionToolbar, MoreFilters } from "@/components/features/activity/interaction-filters.tsx";
import { InteractionHeader, InteractionRow } from "@/components/features/activity/interaction-row.tsx";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { useGuildUsers } from "@/hooks/use-guild-users.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useOnlinePlayers } from "@/hooks/use-players.ts";
import {
    EMPTY_INTERACTION_FILTERS,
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
function InteractionsLog() {
    const [filters, setFilters] = useState<InteractionFilters>(EMPTY_INTERACTION_FILTERS);
    const [moreOpen, setMoreOpen] = useState(false);
    const [paused, setPaused] = useState(false);
    const query = useDebounce(filters, 500);
    const params = useMemo(() => toInteractionParams(query, PAGE_SIZE), [query]);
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
        setFilters((previous) => ({ ...previous, ...updates }));
    }

    return (
        <div data-slot="interactions-log" className="@container flex flex-col gap-3 pt-1">
            {/* Stays at the top while the list scrolls, so search, filters and Live are always in reach. */}
            <div data-slot="interactions-controls" className="sticky top-0 z-30 -mx-2 -mt-1 flex flex-col gap-3 bg-card px-2 pt-1 pb-2">
                <InteractionToolbar filters={filters} onChange={change} moreOpen={moreOpen} onMoreOpenChange={setMoreOpen}>
                    <span className="text-xs text-muted-foreground tabular-nums">
                        <b className="text-sm text-foreground">{interactions.length}</b>{" "}
                        {hasNextPage ? "loaded · newest first" : interactions.length === 1 ? "result" : "results"}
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
                </InteractionToolbar>

                {moreOpen && <MoreFilters filters={filters} onChange={change} playerOf={playerOf} />}
                <ActiveFilters filters={filters} onChange={change} playerOf={playerOf} />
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
                        description="Try fewer filters, a wider area or a longer time window."
                        action={
                            <Button size="sm" variant="outline" onClick={() => setFilters(EMPTY_INTERACTION_FILTERS)}>
                                Clear all
                            </Button>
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
