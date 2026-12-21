import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MagnifyingGlassIcon, UsersIcon } from "@phosphor-icons/react";
import { formatDate, formatDistanceToNowStrict, startOfYear, subDays } from "date-fns";

import type { UserOut, UserSortBy } from "@/api/nexuscore/model";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useOnlinePlayers, usePlayerCount, usePlayerDirectory, type PlayerFilters } from "@/hooks/use-players.ts";
import { cn } from "@/lib/utils.ts";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { FilterMenu } from "@/components/common/filter-menu.tsx";
import { NugIcon } from "@/components/common/mc/nug-icon.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { RoleTag } from "@/components/admin/tag.tsx";
import { toneProgress } from "@/components/admin/tone.ts";

type Show = "all" | "online" | "patrons" | "left";
type Sort = "last_active" | "level" | "balance" | "joined" | "name";
type RoleFilter = "any" | "Owner" | "Community Manager" | "Member";
type LevelFilter = "any" | "low" | "mid" | "high";
type JoinedFilter = "any" | "30d" | "year" | "before";

const SORTS: Record<Sort, { label: string; by: UserSortBy; order: "asc" | "desc"; describe: string }> = {
    last_active: { label: "Last active", by: "last_message", order: "desc", describe: "sorted by last active" },
    level: { label: "Level", by: "level", order: "desc", describe: "highest level first" },
    balance: { label: "Balance", by: "balance", order: "desc", describe: "richest first" },
    joined: { label: "Joined", by: "join_date", order: "desc", describe: "newest first" },
    name: { label: "Name", by: "username", order: "asc", describe: "A to Z" },
};

const LEVELS: Record<LevelFilter, { label: string; min?: number; max?: number }> = {
    any: { label: "Any" },
    low: { label: "1–9", max: 9 },
    mid: { label: "10–24", min: 10, max: 24 },
    high: { label: "25+", min: 25 },
};

/** Grid columns shared by the header and every row. */
const COLUMNS = "grid grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] items-center gap-3";

function joinedRange(filter: JoinedFilter): Pick<PlayerFilters, "joined_after" | "joined_before"> {
    const now = new Date();
    if (filter === "30d") return { joined_after: subDays(now, 30).toISOString().slice(0, 10) };
    if (filter === "year") return { joined_after: startOfYear(now).toISOString().slice(0, 10) };
    if (filter === "before") return { joined_before: startOfYear(now).toISOString().slice(0, 10) };
    return {};
}

/**
 * Every member: search, the All / Online / Patrons / Left tabs, filters and a
 * sort. More rows load as you scroll; each row opens the player's profile.
 */
export function PlayerDirectory({ className }: { className?: string }) {
    const [search, setSearch] = useState("");
    const [show, setShow] = useState<Show>("all");
    const [sort, setSort] = useState<Sort>("last_active");
    const [role, setRole] = useState<RoleFilter>("any");
    const [level, setLevel] = useState<LevelFilter>("any");
    const [joined, setJoined] = useState<JoinedFilter>("any");
    const term = useDebounce(search.trim(), 300);
    const online = useOnlinePlayers();
    const onlineIds = useMemo(() => [...online.ids].sort((a, b) => a - b), [online.ids]);

    const shared: PlayerFilters = {
        search: term || undefined,
        roles: role === "any" ? undefined : [role],
        level_min: LEVELS[level].min,
        level_max: LEVELS[level].max,
        ...joinedRange(joined),
    };
    const byShow: Record<Show, PlayerFilters> = {
        all: { ...shared, active: true },
        online: { ...shared, active: true, thorny_ids: onlineIds.length ? onlineIds : [-1] },
        patrons: { ...shared, active: true, patron: true },
        left: { ...shared, active: false },
    };
    const counts = {
        all: usePlayerCount(byShow.all).count,
        online: usePlayerCount(byShow.online).count,
        patrons: usePlayerCount(byShow.patrons).count,
        left: usePlayerCount(byShow.left).count,
    };

    const directory = usePlayerDirectory({ ...byShow[show], sort_by: SORTS[sort].by, sort_order: SORTS[sort].order });
    const players = directory.data?.pages.flatMap((page) => page.items) ?? [];
    const total = directory.data?.pages[0]?.total ?? 0;
    const sentinelRef = useInfiniteScroll(
        Boolean(directory.hasNextPage) && !directory.isFetchingNextPage,
        () => directory.fetchNextPage(),
        players.length,
    );
    const filtered = Boolean(term) || role !== "any" || level !== "any" || joined !== "any";

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title="Directory"
                description={`${(counts.all ?? 0).toLocaleString()} members, ${SORTS[sort].describe}`}
                action={
                    <FilterMenu
                        label="Sort"
                        value={sort}
                        onChange={setSort}
                        options={(Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: SORTS[value].label }))}
                    />
                }
            />

            <div className="flex flex-wrap items-center gap-2 px-1">
                <InputGroup className="h-8 w-full sm:max-w-64">
                    <InputGroupAddon>
                        <MagnifyingGlassIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name, gamertag…"
                        aria-label="Search players"
                    />
                </InputGroup>
                <Tabs value={show} onValueChange={(value) => setShow(value as Show)}>
                    <TabsList aria-label="Show">
                        {(["all", "online", "patrons", "left"] as Show[]).map((value) => (
                            <TabsTrigger key={value} value={value}>
                                {{ all: "All", online: "Online", patrons: "Patrons", left: "Left" }[value]}
                                <span className="text-xs text-muted-foreground tabular-nums">{counts[value] ?? "–"}</span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <div className="flex flex-wrap gap-2 lg:ml-auto">
                    <FilterMenu
                        label="Role"
                        value={role}
                        onChange={setRole}
                        options={[
                            { value: "any", label: "Any" },
                            { value: "Owner", label: "Owner" },
                            { value: "Community Manager", label: "Community Manager" },
                            { value: "Member", label: "Member" },
                        ]}
                    />
                    <FilterMenu
                        label="Level"
                        value={level}
                        onChange={setLevel}
                        options={(Object.keys(LEVELS) as LevelFilter[]).map((value) => ({ value, label: LEVELS[value].label }))}
                    />
                    <FilterMenu
                        label="Joined"
                        value={joined}
                        onChange={setJoined}
                        options={[
                            { value: "any", label: "Any time" },
                            { value: "30d", label: "Last 30 days" },
                            { value: "year", label: "This year" },
                            { value: "before", label: "Before this year" },
                        ]}
                    />
                </div>
            </div>

            <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                    <div className={cn(COLUMNS, "px-3 py-2 text-xs text-muted-foreground")} role="row">
                        <span>Player</span>
                        <span>Role</span>
                        <span>Level</span>
                        <span>Balance</span>
                        <span>Last active</span>
                        <span>Joined</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        {players.map((user) => (
                            <DirectoryRow key={user.thorny_id} user={user} online={online.ids.has(user.thorny_id)} />
                        ))}
                    </div>
                </div>
            </div>

            {players.length === 0 && !directory.isPending && (
                <EmptyState
                    icon={<UsersIcon />}
                    title={filtered ? "No players match" : "No players here"}
                    description={filtered ? "Try another name or loosen the filters." : undefined}
                />
            )}

            {/* Scrolling near this loads the next page. */}
            <div ref={sentinelRef} className="px-1 pb-1 text-xs text-muted-foreground">
                {directory.isFetchingNextPage
                    ? "Loading more…"
                    : `Showing ${players.length.toLocaleString()} of ${total.toLocaleString()}`}
            </div>
        </AdminCard>
    );
}

function DirectoryRow({ user, online }: { user: UserOut; online: boolean }) {
    const xp = user.required_xp ? Math.min(100, (user.xp / user.required_xp) * 100) : 0;

    return (
        <Link
            to="/admin/players/$thornyId"
            params={{ thornyId: String(user.thorny_id) }}
            className={cn(rowClasses(online), COLUMNS, "min-h-14 transition-colors outline-none hover:bg-row-live focus-visible:ring-2 focus-visible:ring-ring/50")}
        >
            <PlayerName player={playerFromUser(user)} online={online} size={40} withGamertag />
            <span className="min-w-0 truncate">
                <RoleTag role={user.role} />
            </span>
            <span className="flex items-center gap-3">
                <span className="w-6 text-sm tabular-nums">{user.level}</span>
                <Progress
                    value={xp}
                    aria-label={`${user.xp} of ${user.required_xp} XP to level ${user.level + 1}`}
                    className={cn("h-1 max-w-20 bg-track", toneProgress.violet)}
                />
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm tabular-nums">
                <NugIcon className="h-4" />
                {user.balance.toLocaleString()}
                <span className="sr-only">nugs</span>
            </span>
            <span className="truncate text-sm">
                {online ? (
                    <span className="inline-flex items-center gap-1.5 text-green-500">
                        <span className="size-1.5 rounded-full bg-current" />
                        Online now
                    </span>
                ) : user.last_message ? (
                    <span className="text-muted-foreground">{formatDistanceToNowStrict(new Date(user.last_message), { addSuffix: true })}</span>
                ) : (
                    <span className="text-muted-foreground">—</span>
                )}
            </span>
            <span className="text-sm text-muted-foreground">{formatDate(new Date(user.join_date), "MMM yyyy")}</span>
        </Link>
    );
}
