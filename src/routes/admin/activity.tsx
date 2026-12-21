import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { HardDrivesIcon, PulseIcon, SparkleIcon } from '@phosphor-icons/react'
import { ComingSoonBanner } from '@/components/admin/coming-soon.tsx'
import { EmptyState } from '@/components/admin/empty-state.tsx'
import { InfoTabs, TabLine } from '@/components/admin/info-tabs.tsx'
import { InteractionsLog } from '@/components/features/activity/interactions-log.tsx'

const activitySearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the default tab.
    tab: z.enum(['highlights', 'interactions', 'server']).optional().catch(undefined),
})

export const Route = createFileRoute('/admin/activity')({
    validateSearch: (search) => activitySearchSchema.parse(search),
    staticData: {
        pageTitle: 'Activity log',
    },
    component: ActivityPage,
})

const ACTIVITY_REQUEST = '#13-activity-feed'

function ActivityPage() {
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    // Interactions is the only section the API serves today, so it opens first.
    const tab = search.tab ?? 'interactions'

    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <InfoTabs
                label="Activity log sections"
                layout="fill"
                value={tab}
                onValueChange={(next) =>
                    navigate({ search: (prev) => ({ ...prev, tab: next === 'interactions' ? undefined : next }), replace: true })
                }
                tabs={[
                    {
                        value: 'highlights',
                        icon: <SparkleIcon />,
                        label: 'Highlights',
                        comingSoon: true,
                        summary: 'Sessions, quests, deaths and projects',
                        indicator: <TabLine />,
                    },
                    {
                        value: 'interactions',
                        icon: <PulseIcon />,
                        label: 'Interactions',
                        summary: 'Every block, mob and item',
                        indicator: <TabLine fade="left" />,
                    },
                    {
                        value: 'server',
                        icon: <HardDrivesIcon />,
                        label: 'Server and staff',
                        comingSoon: true,
                        summary: 'Restarts, backups, staff edits',
                        indicator: <TabLine />,
                    },
                ]}
            >
                {tab === 'interactions' && <InteractionsLog />}
                {tab === 'highlights' && (
                    <div className="flex flex-col gap-2 pt-1">
                        <ComingSoonBanner
                            description="One timeline of what matters: who joined and left, quest progress and finishes, deaths, level-ups and project changes, with repeats grouped. Needs the Activity feed in NexusCore."
                            request={ACTIVITY_REQUEST}
                        />
                        <EmptyState
                            icon={<SparkleIcon />}
                            title="Highlights aren't recorded yet"
                            description="Until then, Interactions has every block, mob and death as it happens."
                        />
                    </div>
                )}
                {tab === 'server' && (
                    <div className="flex flex-col gap-2 pt-1">
                        <ComingSoonBanner
                            description="Restarts, backups and every staff edit, with who made it. Needs NexusCore to start recording them."
                            request={ACTIVITY_REQUEST}
                        />
                        <EmptyState
                            icon={<HardDrivesIcon />}
                            title="Nothing recorded yet"
                            description="Server and staff events show here once NexusCore records them."
                        />
                    </div>
                )}
            </InfoTabs>
        </div>
    )
}
