import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import {
    ArrowRightIcon,
    CodeIcon,
    CubeIcon,
    HammerIcon,
    HandTapIcon,
    MapPinIcon,
    PulseIcon,
    SkullIcon,
    SwordIcon,
} from "@phosphor-icons/react";
import { formatDistanceToNowStrict } from "date-fns";

import type { InteractionOut, OnlineMember, UserOut } from "@/api/nexuscore/model";
import { useListInteractionsV1GuildsMeInteractionsGet } from "@/api/nexuscore/guilds/guilds.ts";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { cn } from "@/lib/utils.ts";
import { ACTION_LOOK, actionId, actionsOnMap, groupInteractions } from "@/components/features/players/lib/activity.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { FeedRow, LiveToggle } from "@/components/admin/feed-row.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";

// The map needs the browser, and is a lot to load for the rest of the page
const PlayerMap = lazy(() => import("@/components/features/map/embed/player-map.tsx").then((module) => ({ default: module.PlayerMap })));

type Show = "all" | "mine" | "place" | "kill" | "die";

const SHOW_LABEL: Record<Show, string> = { all: "All", mine: "Mined", place: "Placed", kill: "Mobs", die: "Deaths" };

const ACTION_ICON: Record<InteractionOut["type"], React.ReactNode> = {
    mine: <HammerIcon />,
    place: <CubeIcon />,
    kill: <SwordIcon />,
    use: <HandTapIcon />,
    die: <SkullIcon />,
    scriptevent: <CodeIcon />,
};

/** A fresh row is one from the last two minutes. */
const FRESH_MS = 2 * 60_000;

/**
 * Where the player is and what they are doing: a map that follows them, and
 * their interactions, grouped and refreshed every 10 seconds. Each row is also
 * a marker on the map, which lights up when you point at the row.
 */
export function PlayerLiveCard({ user, online }: { user: UserOut; online: OnlineMember | undefined }) {
    const [paused, setPaused] = useState(false);
    const [show, setShow] = useState<Show>("all");
    const { data, isPending } = useListInteractionsV1GuildsMeInteractionsGet(
        {
            thorny_ids: [user.thorny_id],
            interaction_types: show === "all" ? undefined : [show],
            page_size: 60,
        },
        { query: { refetchInterval: paused ? false : 10_000 } },
    );
    const groups = useMemo(() => groupInteractions(data ?? []).slice(0, 12), [data]);

    // The profile loads once, so after they leave this is newer
    const lastOnline = useRef(online);
    if (online) lastOnline.current = online;
    const { location, dimension } = lastOnline.current ?? user;
    const { xuid, name } = playerFromUser(user);

    const [pointedId, setPointedId] = useState<string | null>(null);

    return (
        <AdminCard>
            <AdminCardHeader
                title="Where they are"
                description="Their position and what they're doing, updated as it happens"
                action={
                    <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                        <Link to="/admin/activity">
                            Activity log <ArrowRightIcon />
                        </Link>
                    </Button>
                }
            />
            <div className="grid gap-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="relative h-80 lg:h-auto lg:min-h-96">
                    {location ? (
                        <ClientOnly>
                            <Suspense fallback={<div className="size-full animate-pulse rounded-xl bg-muted" />}>
                                <PlayerMap
                                    key={user.thorny_id}
                                    player={{ thorny_id: user.thorny_id, whitelist: name, xuid: xuid ?? null, location, dimension: dimension ?? "minecraft:overworld" }}
                                    online={Boolean(online)}
                                    actions={actionsOnMap(groups)}
                                    pointedId={pointedId}
                                />
                            </Suspense>
                        </ClientOnly>
                    ) : (
                        <EmptyState icon={<MapPinIcon />} title="No position yet" description="The map shows up once they've been on the server." />
                    )}
                </div>

                <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 px-1">
                        <p className="text-sm font-bold">Activity</p>
                        <LiveToggle paused={paused} onPausedChange={setPaused} />
                    </div>
                    <Tabs value={show} onValueChange={(value) => setShow(value as Show)} className="px-1">
                        <TabsList aria-label="Show">
                            {(Object.keys(SHOW_LABEL) as Show[]).map((value) => (
                                <TabsTrigger key={value} value={value}>
                                    {SHOW_LABEL[value]}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                    {groups.length === 0 && !isPending ? (
                        <EmptyState icon={<PulseIcon />} title="Nothing yet" description="Their blocks, mobs and deaths show up here as they happen." />
                    ) : (
                        <div className="flex max-h-96 flex-col gap-2 overflow-y-auto [&>*]:shrink-0">
                            {groups.map((group) => {
                                const { latest, count } = group;
                                const action = ACTION_LOOK[latest.type];
                                const id = actionId(group);
                                const time = new Date(latest.time);
                                return (
                                    <FeedRow
                                        key={latest.interaction_id}
                                        icon={ACTION_ICON[latest.type]}
                                        tone={action.tone}
                                        title={
                                            <>
                                                {action.verb} <b>{formatNamespacedId(latest.reference)}</b>
                                                {count > 1 && <span className="text-muted-foreground"> ×{count}</span>}
                                            </>
                                        }
                                        meta={[latest.mainhand && formatNamespacedId(latest.mainhand), latest.coordinates.join(", ")].filter(Boolean).join(" · ")}
                                        time={formatDistanceToNowStrict(time)}
                                        fresh={Date.now() - time.getTime() < FRESH_MS}
                                        onPointerEnter={() => setPointedId(id)}
                                        onPointerLeave={() => setPointedId(null)}
                                        className={cn(pointedId === id && "bg-row-live")}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AdminCard>
    );
}
