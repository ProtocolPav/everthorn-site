import { useMemo } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { HardDrivesIcon, PulseIcon, SparkleIcon } from '@phosphor-icons/react'
import { ComingSoonBanner } from '@/components/admin/coming-soon.tsx'
import { EmptyState } from '@/components/admin/empty-state.tsx'
import { InfoTabs, TabLine } from '@/components/admin/info-tabs.tsx'
import { InteractionsLog } from '@/components/features/activity/interactions-log.tsx'
import { filtersFromSearch, searchFromFilters } from '@/components/features/activity/lib/interaction-filters.ts'

// .catch() everywhere, so stale or hand-edited URLs fall back to "no filter" instead of erroring.
const activitySearchSchema = z.object({
    tab: z.enum(['highlights', 'interactions', 'server']).optional().catch(undefined),
    // Interactions filters; see searchFromFilters.
    q: z.string().optional().catch(undefined),
    action: z.array(z.enum(['kill', 'mine', 'place', 'use', 'die', 'scriptevent'])).optional().catch(undefined),
    dim: z.array(z.string()).optional().catch(undefined),
    player: z.array(z.number()).optional().catch(undefined),
    from: z.string().optional().catch(undefined),
    to: z.string().optional().catch(undefined),
    since: z.enum(['1h', '24h', '7d', '30d']).optional().catch(undefined),
    after: z.string().optional().catch(undefined),
    before: z.string().optional().catch(undefined),
    // The Interactions tab as a list (the default) or on the map.
    view: z.enum(['map']).optional().catch(undefined),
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
    const filters = useMemo(() => filtersFromSearch(search), [search])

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
                {tab === 'interactions' && (
                    <InteractionsLog
                        filters={filters}
                        view={search.view ?? 'list'}
                        onViewChange={(next) =>
                            navigate({ search: (prev) => ({ ...prev, view: next === 'map' ? 'map' : undefined }), replace: true })
                        }
                        onFiltersChange={(next) =>
                            navigate({ search: (prev) => ({ tab: prev.tab, view: prev.view, ...searchFromFilters(next) }), replace: true })
                        }
                    />
                )}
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
