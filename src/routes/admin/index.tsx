import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowClockwiseIcon, HandWavingIcon } from '@phosphor-icons/react'

import { useGetGuildPlaytimeV1GuildsMePlaytimeGet } from "@/api/nexuscore/guilds/guilds.ts";
import { authClient } from "@/lib/auth-client.ts";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { DailyPlaytimeAreaChart } from "@/components/features/playtime/daily-area-chart.tsx";
import { MonthlyPlaytimeBarChart } from "@/components/features/playtime/monthly-bar-chart.tsx";
import { WeeklyPlaytimeAreaChart } from "@/components/features/playtime/weekly-area-chart.tsx";
import ServerOverview from "@/components/features/geode-panel/server-overview.tsx";
import { ActiveQuestsCard } from "@/components/features/quests/overview/active-quests-card.tsx";
import { ComingUpCard } from "@/components/features/quests/overview/coming-up-card.tsx";
import { ProjectsCard } from "@/components/features/projects/overview/projects-card.tsx";
import { RecentPlayersCard } from "@/components/features/players/overview/recent-players-card.tsx";

export const Route = createFileRoute('/admin/')({
    staticData: {
        pageTitle: "Overview",
        headerActions: <RefreshButton />,
    },
    component: RouteComponent,
})

/** Refetches every query on the page. */
function RefreshButton() {
    const queryClient = useQueryClient()
    const [refreshing, setRefreshing] = useState(false)

    async function refresh() {
        setRefreshing(true)
        try {
            await queryClient.refetchQueries({ type: 'active' })
        } finally {
            setRefreshing(false)
        }
    }

    return (
        <Button variant="outline" size="sm" onClick={refresh} aria-busy={refreshing}>
            <ArrowClockwiseIcon className={cn(refreshing && 'animate-spin')} />
            Refresh
        </Button>
    )
}

function RouteComponent() {
    const { data: playtime } = useGetGuildPlaytimeV1GuildsMePlaytimeGet({
        query: {
            refetchOnReconnect: true,
            refetchOnWindowFocus: true,
            refetchOnMount: true,
        }
    });

    const { data: session } = authClient.useSession();

    return (
        <div className="flex flex-col gap-2 p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
                <HandWavingIcon className="size-6 text-yellow-500" weight="fill" />
                Hi, {session?.user.name}
            </h2>

            <div className="grid gap-2 lg:grid-cols-[1fr_2fr]">
                <RecentPlayersCard className="h-100 lg:h-auto" />

                <div className="flex min-w-0 flex-col gap-2">
                    <div className="grid gap-2 md:grid-cols-2">
                        <DailyPlaytimeAreaChart chartData={playtime} />
                        <MonthlyPlaytimeBarChart chartData={playtime} />
                    </div>
                    <ServerOverview />
                </div>
            </div>

            <WeeklyPlaytimeAreaChart chartData={playtime} />

            <div className="grid gap-2 lg:grid-cols-3">
                <ActiveQuestsCard />
                <ComingUpCard />
                <ProjectsCard />
            </div>
        </div>
    )
}
