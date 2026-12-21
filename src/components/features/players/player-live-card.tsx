import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
    ArrowRightIcon,
    ArrowSquareOutIcon,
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
import { groupInteractions } from "@/components/features/players/lib/activity.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { FeedRow, LiveToggle } from "@/components/admin/feed-row.tsx";
import type { Tone } from "@/components/admin/tone.ts";

type Show = "all" | "mine" | "place" | "kill" | "die";

const SHOW_LABEL: Record<Show, string> = { all: "All", mine: "Mined", place: "Placed", kill: "Mobs", die: "Deaths" };

const ACTION: Record<InteractionOut["type"], { verb: string; icon: React.ReactNode; tone: Tone }> = {
    mine: { verb: "Mined", icon: <HammerIcon />, tone: "grey" },
    place: { verb: "Placed", icon: <CubeIcon />, tone: "grey" },
    kill: { verb: "Killed", icon: <SwordIcon />, tone: "grey" },
    use: { verb: "Used", icon: <HandTapIcon />, tone: "grey" },
    die: { verb: "Died to", icon: <SkullIcon />, tone: "red" },
    scriptevent: { verb: "Script event", icon: <CodeIcon />, tone: "violet" },
};

const DIMENSION: Record<string, string> = {
    "minecraft:overworld": "Overworld",
    "minecraft:the_nether": "Nether",
    "minecraft:the_end": "The End",
};

/** A fresh row is one from the last two minutes. */
const FRESH_MS = 2 * 60_000;

/**
 * Where the player is and what they are doing: their position from the
 * online list, and their interactions, grouped and refreshed every 10 seconds.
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

    const location = online?.location ?? user.location;
    const dimension = online?.dimension ?? user.dimension;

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
                <LocationPanel online={Boolean(online)} location={location} dimension={dimension} />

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
                            {groups.map(({ latest, count }) => {
                                const action = ACTION[latest.type];
                                const time = new Date(latest.time);
                                return (
                                    <FeedRow
                                        key={latest.interaction_id}
                                        icon={action.icon}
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

/**
 * Dimension and coordinates, with a link to the live map centred on them.
 * The embedded, following map comes with the Map & pins screen.
 */
function LocationPanel({ online, location, dimension }: { online: boolean; location: number[] | null; dimension: string | null }) {
    return (
        <div className="flex min-h-48 flex-col justify-between gap-3 rounded-xl bg-row p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5">
                    <span className={online ? "size-1.5 rounded-full bg-green-500" : "size-1.5 rounded-full bg-muted-foreground"} />
                    {dimension ? (DIMENSION[dimension] ?? formatNamespacedId(dimension)) : "Unknown"}
                </span>
                {location && <span className="rounded-md bg-muted px-2 py-0.5 font-mono">{location.join(", ")}</span>}
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center">
                <MapPinIcon className="size-6 text-muted-foreground" />
                <p className="text-sm">{online ? "On the server now" : location ? "Last seen here" : "No position yet"}</p>
                <p className="text-xs text-muted-foreground">The map that follows them comes with Map & pins.</p>
            </div>
            {location && (
                <Button variant="outline" size="sm" asChild className="self-start">
                    <a href={`/map?x=${location[0]}&z=${location[2]}&zoom=3`} target="_blank" rel="noreferrer">
                        Open on the map <ArrowSquareOutIcon />
                    </a>
                </Button>
            )}
        </div>
    );
}
