import { createFileRoute, Link } from '@tanstack/react-router'
import { CaretRightIcon, ClockIcon, StarIcon, TimerIcon, UserIcon } from '@phosphor-icons/react'
import { formatDate } from 'date-fns'

import {
    useGetUserPlaytimeV1GuildsMeUsersThornyIdPlaytimeGet,
    useGetUserV1GuildsMeUsersThornyIdGet,
} from '@/api/nexuscore/users/users.ts'
import { useOnlinePlayers } from '@/hooks/use-players.ts'
import { formatPlaytime } from '@/lib/format.ts'
import { formatMemberFor } from '@/components/features/players/lib/players.ts'
import { NugIcon } from '@/components/common/nug-icon.tsx'
import { StatChip } from '@/components/admin/stat-chip.tsx'
import { EmptyState } from '@/components/admin/empty-state.tsx'
import { playerFromUser } from '@/components/admin/player-row.tsx'
import { PlayerDailyChart, PlayerMonthlyChart } from '@/components/features/playtime/player-playtime-charts.tsx'
import { PlayerHeader } from '@/components/features/players/player-header.tsx'
import { PlayerLiveCard } from '@/components/features/players/player-live-card.tsx'
import { PlayerProjectsCard, PlayerQuestsCard, PlayerSessionsCard } from '@/components/features/players/player-cards.tsx'
import { PlayerAccountCard, PlayerCharacterCard } from '@/components/features/players/player-details.tsx'

export const Route = createFileRoute('/admin/players/$thornyId')({
    staticData: {
        pageTitle: <PlayerBreadcrumb />,
    },
    component: PlayerProfilePage,
})

/** Players › name, in the top bar. */
function PlayerBreadcrumb() {
    const { thornyId } = Route.useParams()
    const { data: user } = useGetUserV1GuildsMeUsersThornyIdGet(Number(thornyId))

    return (
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-base">
            <Link to="/admin/players" className="text-muted-foreground hover:text-foreground">
                Players
            </Link>
            <CaretRightIcon className="size-3 text-muted-foreground" />
            <h1 className="truncate text-base font-bold">{user ? playerFromUser(user).name : '…'}</h1>
        </nav>
    )
}

function PlayerProfilePage() {
    const thornyId = Number(Route.useParams().thornyId)
    const { data: user, isPending, isError } = useGetUserV1GuildsMeUsersThornyIdGet(thornyId)
    const { data: playtime } = useGetUserPlaytimeV1GuildsMeUsersThornyIdPlaytimeGet(thornyId)
    const online = useOnlinePlayers().members.find((member) => member.thorny_id === thornyId)

    if (isError) {
        return (
            <div className="p-6">
                <EmptyState icon={<UserIcon />} title="Player not found" description="They may have a different ThornyID." />
            </div>
        )
    }
    if (isPending || !user) return <div className="p-6 text-sm text-muted-foreground">Loading player…</div>

    const today = playtime?.daily?.find((entry) => entry.day.slice(0, 10) === formatDate(new Date(), 'yyyy-MM-dd'))?.playtime

    return (
        <div className="flex flex-col gap-2 p-6">
            <PlayerHeader user={user} online={Boolean(online)} />

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-card p-2 lg:grid-cols-4">
                <StatChip
                    tone="violet"
                    label="Level"
                    value={user.level}
                    subtext={`${user.xp.toLocaleString()} / ${user.required_xp.toLocaleString()} XP to level ${user.level + 1}`}
                    icon={<StarIcon />}
                />
                <StatChip tone="yellow" label="Balance" value={user.balance.toLocaleString()} subtext="nugs" icon={<NugIcon className="size-4" />} />
                <StatChip
                    tone="sky"
                    label="Playtime"
                    value={playtime ? formatPlaytime(playtime.total, 'hours') : '–'}
                    subtext={today ? `${formatPlaytime(today)} today` : 'None today'}
                    icon={<ClockIcon />}
                />
                <StatChip
                    tone="green"
                    label="Member for"
                    value={formatMemberFor(user.join_date)}
                    subtext={`Since ${formatDate(new Date(user.join_date), 'MMM d, yyyy')}`}
                    icon={<TimerIcon />}
                />
            </div>

            <div className="grid gap-2 lg:grid-cols-2">
                <PlayerDailyChart summary={playtime} />
                <PlayerMonthlyChart summary={playtime} />
            </div>

            <PlayerLiveCard user={user} online={online} />

            <div className="grid gap-2 lg:grid-cols-3">
                <PlayerSessionsCard online={online} />
                <PlayerQuestsCard thornyId={thornyId} />
                <PlayerProjectsCard user={user} />
            </div>

            <div className="grid gap-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <PlayerCharacterCard user={user} />
                <PlayerAccountCard user={user} />
            </div>
        </div>
    )
}
