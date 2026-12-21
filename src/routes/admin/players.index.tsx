import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PulseIcon, StarIcon, UserPlusIcon, UsersIcon } from '@phosphor-icons/react'
import { formatDate, startOfMonth, subMonths } from 'date-fns'

import { useGetGuildPlaytimeV1GuildsMePlaytimeGet } from '@/api/nexuscore/guilds/guilds.ts'
import { useOnlinePlayers, usePlayerCount } from '@/hooks/use-players.ts'
import { StatChip } from '@/components/admin/stat-chip.tsx'
import { PlayerDirectory, playerDirectorySearchSchema, type PlayerDirectorySearch } from '@/components/features/players/player-directory.tsx'
import { BirthdaysCard, NewMembersCard, TopPlaytimeCard } from '@/components/features/players/player-side-cards.tsx'

export const Route = createFileRoute('/admin/players/')({
    validateSearch: (search) => playerDirectorySearchSchema.parse(search),
    staticData: {
        pageTitle: 'Players',
    },
    component: PlayersPage,
})

function PlayersPage() {
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const setSearch = (updates: Partial<PlayerDirectorySearch>) =>
        navigate({ search: (prev) => ({ ...prev, ...updates }), replace: true, resetScroll: false })

    return (
        <div className="flex flex-col gap-2 p-6">
            <PlayerStats />
            <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_20rem]">
                <PlayerDirectory search={search} onSearchChange={setSearch} />
                <div className="flex min-w-0 flex-col gap-2">
                    <TopPlaytimeCard />
                    <BirthdaysCard />
                    <NewMembersCard />
                </div>
            </div>
        </div>
    )
}

const day = (date: Date) => formatDate(date, 'yyyy-MM-dd')

/** Members, who's on, who's new and how many support the server. */
function PlayerStats() {
    const now = new Date()
    const thisMonth = startOfMonth(now)
    const lastMonth = subMonths(thisMonth, 1)

    const members = usePlayerCount({ active: true }).count
    const left = usePlayerCount({ active: false }).count
    const patrons = usePlayerCount({ active: true, patron: true }).count
    const joinedThisMonth = usePlayerCount({ joined_after: day(thisMonth) }).count
    const joinedLastMonth = usePlayerCount({ joined_after: day(lastMonth), joined_before: day(thisMonth) }).count
    const online = useOnlinePlayers()
    const { data: playtime } = useGetGuildPlaytimeV1GuildsMePlaytimeGet()
    const playedToday = playtime?.daily_playtime?.[0]?.unique_players

    const show = (value: number | undefined) => (value === undefined ? '–' : value.toLocaleString())

    return (
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-card p-2 lg:grid-cols-4">
            <StatChip
                tone="sky"
                label="Members"
                value={show(members)}
                subtext={left === undefined ? undefined : `${left.toLocaleString()} have left the server`}
                icon={<UsersIcon />}
            />
            <StatChip
                tone="green"
                label="Online now"
                value={online.members.length}
                subtext={playedToday === undefined ? undefined : `${playedToday} played today`}
                icon={<PulseIcon />}
            />
            <StatChip
                tone="violet"
                label="New this month"
                value={show(joinedThisMonth)}
                subtext={joinedLastMonth === undefined ? undefined : `${joinedLastMonth} in ${formatDate(lastMonth, 'MMMM')}`}
                icon={<UserPlusIcon />}
            />
            <StatChip
                tone="patron"
                label="Patrons"
                value={show(patrons)}
                subtext={members && patrons !== undefined ? `${Math.round((patrons / members) * 100)}% of members` : undefined}
                icon={<StarIcon />}
            />
        </div>
    )
}
