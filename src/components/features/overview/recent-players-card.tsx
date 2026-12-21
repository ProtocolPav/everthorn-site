import { useEffect, useRef, useState } from "react";
import { CaretDownIcon, CaretUpIcon, UsersIcon } from "@phosphor-icons/react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "@tanstack/react-router";

import type { SessionOut } from "@/api/nexuscore/model";
import { useListSessionsV1GuildsMeSessionsGet } from "@/api/nexuscore/guilds/guilds.ts";
import { cn } from "@/lib/utils.ts";
import { formatPlaytime } from "@/lib/format.ts";
import { useLiveDuration } from "@/hooks/use-live-duration.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { PlayerRow, playerFromUser } from "@/components/admin/player-row.tsx";

/** A row's height plus the 8px gap, for paging with the arrows. */
const ITEM_HEIGHT = 64;

/**
 * Who is on now, then who played last, newest first. The arrows page through
 * the list two rows at a time.
 */
export function RecentPlayersCard({ className }: { className?: string }) {
    const { data, isPending, isError } = useListSessionsV1GuildsMeSessionsGet(
        {},
        { query: { refetchOnReconnect: true, refetchOnWindowFocus: true, refetchOnMount: true, staleTime: 1000 } },
    );
    const sessions = isPending || isError ? [] : data;

    const listRef = useRef<HTMLDivElement>(null);
    const [visibleCount, setVisibleCount] = useState(1);
    const [offset, setOffset] = useState(0);

    useEffect(() => {
        const element = listRef.current;
        if (!element) return;
        const update = () => setVisibleCount(Math.max(1, Math.floor((element.clientHeight + 8) / ITEM_HEIGHT)));
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const maxOffset = Math.max(0, sessions.length - visibleCount);
    const online = sessions.filter((session) => session.end == null).length;

    return (
        <AdminCard className={cn("overflow-hidden", className)}>
            <AdminCardHeader
                title="Recent Players"
                description={`${online} ${online === 1 ? "player" : "players"} online`}
                action={
                    sessions.length > visibleCount && (
                        <div className="flex gap-1">
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Earlier in the list"
                                disabled={offset === 0}
                                onClick={() => setOffset((value) => Math.max(0, value - 2))}
                            >
                                <CaretUpIcon />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Further down the list"
                                disabled={offset >= maxOffset}
                                onClick={() => setOffset((value) => Math.min(maxOffset, value + 2))}
                            >
                                <CaretDownIcon />
                            </Button>
                        </div>
                    )
                }
            />

            {/* The rows sit out of flow, so the card takes its height from the grid row, not the list. */}
            <div ref={listRef} className="relative min-h-0 flex-1 overflow-hidden">
                {sessions.length > 0 ? (
                    <>
                        <div
                            className="absolute inset-x-0 top-0 flex flex-col gap-2 transition-transform duration-300 ease-in-out"
                            style={{ transform: `translateY(-${Math.min(offset, maxOffset) * ITEM_HEIGHT}px)` }}
                        >
                            {sessions.map((session) => (
                                <SessionRow key={`${session.user.thorny_id}-${session.start}`} session={session} />
                            ))}
                        </div>
                        {offset > 0 && (
                            <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-linear-to-b from-card to-transparent" />
                        )}
                        {offset < maxOffset && (
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-card to-transparent" />
                        )}
                    </>
                ) : (
                    <EmptyState
                        className="h-full"
                        icon={<UsersIcon />}
                        title="No recent sessions"
                        description="No one has played recently. Check back later."
                    />
                )}
            </div>
        </AdminCard>
    );
}

function formatDateTime(value: string) {
    return new Intl.DateTimeFormat("en-GB", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

/** One session: live time while the player is on, otherwise how long and when. Opens the profile. */
function SessionRow({ session }: { session: SessionOut }) {
    const online = session.end == null;
    const live = useLiveDuration(session.start, online);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Link
                    to="/admin/players/$thornyId"
                    params={{ thornyId: String(session.user.thorny_id) }}
                    className="shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                <PlayerRow
                    player={playerFromUser(session.user)}
                    online={online}
                    value={online ? live : formatPlaytime(session.duration)}
                    meta={online ? "Online" : formatDistanceToNow(new Date(session.end!), { addSuffix: true })}
                    className="h-14 transition-colors hover:bg-row-live"
                />
                </Link>
            </TooltipTrigger>
            <TooltipContent side="left" className="p-2">
                <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted-foreground">Started</dt>
                    <dd className="text-right tabular-nums">{formatDateTime(session.start)}</dd>
                    {!online && (
                        <>
                            <dt className="text-muted-foreground">Ended</dt>
                            <dd className="text-right tabular-nums">{formatDateTime(session.end!)}</dd>
                            <dt className="text-muted-foreground">Total</dt>
                            <dd className="text-right font-bold tabular-nums">{formatPlaytime(session.duration)}</dd>
                        </>
                    )}
                </dl>
            </TooltipContent>
        </Tooltip>
    );
}
