import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarBlankIcon, IdentificationBadgeIcon, StairsIcon, UserCircleIcon, UsersIcon } from "@phosphor-icons/react";
import { formatDate, formatDistanceToNowStrict, startOfYear, subDays } from "date-fns";
import { z } from "zod";

import type { UserOut, UserSortBy } from "@/api/nexuscore/model";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useUrlSearchText } from "@/hooks/use-url-search-text.ts";
import { useOnlinePlayers, usePlayerCount, usePlayerDirectory, type PlayerFilters } from "@/hooks/use-players.ts";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { NugIcon } from "@/components/common/mc/nug-icon.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { ClearFiltersButton, FilterBar, FilterOptionsPill, FilterSearch, SortPill } from "@/components/admin/filter-bar.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { RoleTag } from "@/components/admin/tag.tsx";
import { toneProgress } from "@/components/admin/tone.ts";

const SHOWS = ["all", "online", "patrons", "left"] as const;
const SORTS_KEYS = ["last_active", "level", "balance", "joined", "name"] as const;
const ROLES = ["Owner", "Community Manager", "Member"] as const;
const LEVEL_KEYS = ["low", "mid", "high"] as const;
const JOINED_KEYS = ["30d", "year", "before"] as const;

type Show = (typeof SHOWS)[number];
type Sort = (typeof SORTS_KEYS)[number];
type LevelFilter = (typeof LEVEL_KEYS)[number];
type JoinedFilter = (typeof JOINED_KEYS)[number];

/** The directory's state in the page address; empty values are left out. */
export const playerDirectorySearchSchema = z.object({
    q: z.string().optional().catch(undefined),
    show: z.enum(SHOWS).optional().catch(undefined),
    role: z.array(z.enum(ROLES)).optional().catch(undefined),
    level: z.enum(LEVEL_KEYS).optional().catch(undefined),
    joined: z.enum(JOINED_KEYS).optional().catch(undefined),
    sort: z.enum(SORTS_KEYS).optional().catch(undefined),
});
export type PlayerDirectorySearch = z.infer<typeof playerDirectorySearchSchema>;

const SORTS: Record<Sort, { label: string; by: UserSortBy; order: "asc" | "desc"; describe: string }> = {
    last_active: { label: "Last active", by: "last_message", order: "desc", describe: "sorted by last active" },
    level: { label: "Level", by: "level", order: "desc", describe: "highest level first" },
    balance: { label: "Balance", by: "balance", order: "desc", describe: "richest first" },
    joined: { label: "Joined", by: "join_date", order: "desc", describe: "newest first" },
    name: { label: "Name", by: "username", order: "asc", describe: "A to Z" },
};

const LEVELS: Record<LevelFilter, { label: string; min?: number; max?: number }> = {
    low: { label: "1–9", max: 9 },
    mid: { label: "10–24", min: 10, max: 24 },
    high: { label: "25+", min: 25 },
};

const JOINED: Record<JoinedFilter, string> = {
    "30d": "Last 30 days",
    year: "This year",
    before: "Before this year",
};

const SHOW_LABEL: Record<Show, string> = { all: "Members", online: "Online", patrons: "Patrons", left: "Left the server" };

/** Grid columns shared by the header and every row. */
const COLUMNS = "grid grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] items-center gap-3";

/** Local calendar days: toISOString() would shift them a day back anywhere east of UTC. */
function joinedRange(filter: JoinedFilter | undefined): Pick<PlayerFilters, "joined_after" | "joined_before"> {
    const now = new Date();
    const day = (date: Date) => formatDate(date, "yyyy-MM-dd");
    if (filter === "30d") return { joined_after: day(subDays(now, 30)) };
    if (filter === "year") return { joined_after: day(startOfYear(now)) };
    if (filter === "before") return { joined_before: day(startOfYear(now)) };
    return {};
}

interface PlayerDirectoryProps {
    search: PlayerDirectorySearch;
    onSearchChange: (updates: Partial<PlayerDirectorySearch>) => void;
    className?: string;
}

/**
 * Every member: the filter bar (search, Status, Role,
 * Level, Joined and a sort), kept in the page address. More rows load as you
 * scroll; each row opens the player's profile.
 */
export function PlayerDirectory({ search, onSearchChange, className }: PlayerDirectoryProps) {
    const show = search.show ?? "all";
    const sort = search.sort ?? "last_active";
    const roles = search.role ?? [];
    const [text, setText] = useUrlSearchText(search.q ?? "", (q) => onSearchChange({ q: q || undefined }), 300);
    const term = (search.q ?? "").trim();
    const online = useOnlinePlayers();
    const onlineIds = useMemo(() => [...online.ids].sort((a, b) => a - b), [online.ids]);

    const shared: PlayerFilters = {
        search: term || undefined,
        roles: roles.length ? [...roles] : undefined,
        level_min: search.level ? LEVELS[search.level].min : undefined,
        level_max: search.level ? LEVELS[search.level].max : undefined,
        ...joinedRange(search.joined),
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
    const filtered = show !== "all" || Boolean(term) || roles.length > 0 || Boolean(search.level) || Boolean(search.joined);

    function clearAll() {
        setText("", true);
        onSearchChange({ q: undefined, show: undefined, role: undefined, level: undefined, joined: undefined });
    }

    function removeLast() {
        if (search.joined) onSearchChange({ joined: undefined });
        else if (search.level) onSearchChange({ level: undefined });
        else if (roles.length) onSearchChange({ role: roles.slice(0, -1).length ? roles.slice(0, -1) : undefined });
        else if (show !== "all") onSearchChange({ show: undefined });
    }

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Directory" description={`${(counts.all ?? 0).toLocaleString()} members, ${SORTS[sort].describe}`} />

            <FilterBar
                className="px-1"
                end={
                    <>
                        {filtered && <ClearFiltersButton onClear={clearAll} />}
                        <SortPill
                            options={SORTS_KEYS.map((value) => ({ value, label: SORTS[value].label }))}
                            value={sort}
                            onChange={(next) => onSearchChange({ sort: next === "last_active" ? undefined : next })}
                        />
                    </>
                }
            >
                <FilterSearch
                    value={text}
                    onChange={setText}
                    placeholder="Search name or gamertag…"
                    loading={directory.isFetching && !directory.isFetchingNextPage}
                    onBackspaceEmpty={removeLast}
                />
                <FilterOptionsPill
                    label="Status"
                    icon={<UserCircleIcon />}
                    single
                    options={SHOWS.filter((value) => value !== "all").map((value) => ({ value, label: SHOW_LABEL[value], hint: counts[value] ?? "–" }))}
                    selected={show === "all" ? [] : [show]}
                    onSelectedChange={(next) => onSearchChange({ show: next[0] })}
                />
                <FilterOptionsPill
                    label="Role"
                    icon={<IdentificationBadgeIcon />}
                    options={ROLES.map((value) => ({ value, label: value }))}
                    selected={roles}
                    onSelectedChange={(next) => onSearchChange({ role: next.length ? next : undefined })}
                />
                <FilterOptionsPill
                    label="Level"
                    icon={<StairsIcon />}
                    single
                    options={LEVEL_KEYS.map((value) => ({ value, label: LEVELS[value].label }))}
                    selected={search.level ? [search.level] : []}
                    onSelectedChange={(next) => onSearchChange({ level: next[0] })}
                />
                <FilterOptionsPill
                    label="Joined"
                    icon={<CalendarBlankIcon />}
                    single
                    options={JOINED_KEYS.map((value) => ({ value, label: JOINED[value] }))}
                    selected={search.joined ? [search.joined] : []}
                    onSelectedChange={(next) => onSearchChange({ joined: next[0] })}
                />
            </FilterBar>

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
                    action={
                        filtered ? (
                            <Button variant="outline" size="sm" onClick={clearAll}>
                                Clear filters
                            </Button>
                        ) : undefined
                    }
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
