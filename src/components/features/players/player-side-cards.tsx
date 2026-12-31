import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CakeIcon, TrophyIcon, UserPlusIcon } from "@phosphor-icons/react";
import { differenceInCalendarDays, formatDate, startOfMonth, subDays } from "date-fns";

import { useGetPlaytimeLeaderboardV1GuildsMeLeaderboardPlaytimeMonthGet } from "@/api/nexuscore/leaderboards/leaderboards.ts";
import { useListUsersV1GuildsMeUsersGet } from "@/api/nexuscore/users/users.ts";
import { useOnlinePlayers } from "@/hooks/use-players.ts";
import { formatPlaytime } from "@/lib/format.ts";
import { daysAway, nextBirthday } from "@/components/features/players/lib/players.ts";
import { cn } from "@/lib/utils.ts";
import { Progress } from "@/components/ui/progress.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { ItemRow } from "@/components/admin/item-row.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { PlayerRow, playerFromUser } from "@/components/admin/player-row.tsx";
import { RangeTabs } from "@/components/admin/range-tabs.tsx";
import { toneProgress } from "@/components/admin/tone.ts";

const TOP = 5;

/** A player row that opens the profile. */
function ProfileLink({ thornyId, children }: { thornyId: number; children: React.ReactNode }) {
    return (
        <Link
            to="/admin/players/$thornyId"
            params={{ thornyId: String(thornyId) }}
            className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&>*]:transition-colors [&>*]:hover:bg-row-live"
        >
            {children}
        </Link>
    );
}

/** This month's playtime leaderboard, top five. A weekly board needs nexuscore#202. */
export function TopPlaytimeCard({ className }: { className?: string }) {
    const [range, setRange] = useState<"week" | "month">("month");
    const month = formatDate(startOfMonth(new Date()), "yyyy-MM-dd");
    const { data: board, isPending } = useGetPlaytimeLeaderboardV1GuildsMeLeaderboardPlaytimeMonthGet(month);
    const top = (board?.leaderboard ?? []).slice(0, TOP);
    const { data: users } = useListUsersV1GuildsMeUsersGet(
        { thorny_ids: top.map((entry) => entry.thorny_id), limit: TOP },
        { query: { enabled: top.length > 0 } },
    );
    const byId = new Map((users?.items ?? []).map((user) => [user.thorny_id, user]));
    const online = useOnlinePlayers();
    const best = top[0]?.value || 1;

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title="Top Playtime"
                description="This month"
                action={
                    <RangeTabs
                        label="Top playtime period"
                        value={range}
                        onValueChange={setRange}
                        options={[
                            { value: "week", label: "Week", comingSoon: true },
                            { value: "month", label: "Month" },
                        ]}
                    />
                }
            />
            {top.length === 0 && !isPending ? (
                <EmptyState icon={<TrophyIcon />} title="No playtime yet this month" />
            ) : (
                top.map((entry, index) => {
                    const user = byId.get(entry.thorny_id);
                    if (!user) return null;
                    const player = playerFromUser(user);
                    return (
                        <ProfileLink key={entry.thorny_id} thornyId={entry.thorny_id}>
                            <ItemRow
                                leading={
                                    <span className="flex items-center gap-3">
                                        <span className="w-3 text-center text-sm text-muted-foreground tabular-nums">{index + 1}</span>
                                        <PlayerHead
                                            xuid={user.xuid}
                                            name={player.name}
                                            size={40}
                                            online={online.ids.has(user.thorny_id)}
                                            patron={player.patron}
                                        />
                                    </span>
                                }
                                title={player.name}
                                value={formatPlaytime(entry.value, "hours")}
                                live={online.ids.has(user.thorny_id)}
                            >
                                <Progress value={(entry.value / best) * 100} aria-hidden className={cn("mt-1.5 h-1 bg-track", toneProgress.sky)} />
                            </ItemRow>
                        </ProfileLink>
                    );
                })
            )}
        </AdminCard>
    );
}

/** Birthdays in the next two weeks, soonest first. */
export function BirthdaysCard({ className }: { className?: string }) {
    const { data, isPending } = useListUsersV1GuildsMeUsersGet({ active: true, birthday_upcoming_days: 14, limit: 20 });
    const now = useMemo(() => new Date(), []);
    const upcoming = useMemo(
        () =>
            (data?.items ?? [])
                .filter((user) => user.birthday)
                .map((user) => ({ user, date: nextBirthday(user.birthday!) }))
                .filter(({ date }) => differenceInCalendarDays(date, now) <= 14)
                .sort((a, b) => a.date.getTime() - b.date.getTime()),
        [data, now],
    );

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Birthdays" description="Next 14 days" />
            {upcoming.length === 0 && !isPending ? (
                <EmptyState icon={<CakeIcon />} title="No birthdays coming up" />
            ) : (
                upcoming.map(({ user, date }) => (
                    <ProfileLink key={user.thorny_id} thornyId={user.thorny_id}>
                        <PlayerRow player={playerFromUser(user)} value={formatDate(date, "MMM d")} meta={daysAway(date, now)} />
                    </ProfileLink>
                ))
            )}
        </AdminCard>
    );
}

/** The newest members from the last 30 days. */
export function NewMembersCard({ className }: { className?: string }) {
    const since = formatDate(subDays(new Date(), 30), "yyyy-MM-dd");
    const { data, isPending } = useListUsersV1GuildsMeUsersGet({
        active: true,
        joined_after: since,
        sort_by: "join_date",
        sort_order: "desc",
        limit: 3,
    });
    const users = data?.items ?? [];

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="New Members" description={`Joined in the last 30 days${data ? ` · ${data.total}` : ""}`} />
            {users.length === 0 && !isPending ? (
                <EmptyState icon={<UserPlusIcon />} title="No one new this month" />
            ) : (
                users.map((user) => (
                    <ProfileLink key={user.thorny_id} thornyId={user.thorny_id}>
                        <PlayerRow
                            player={playerFromUser(user)}
                            value={formatDate(new Date(user.join_date), "MMM d")}
                            meta={`Level ${user.level}`}
                        />
                    </ProfileLink>
                ))
            )}
        </AdminCard>
    );
}
