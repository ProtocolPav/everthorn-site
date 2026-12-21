import { useMemo } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ClockCounterClockwiseIcon, InfinityIcon, ScrollIcon, SunHorizonIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { NewQuestButton } from '@/components/features/quests/editor/new-quest-button.tsx'
import { QuestSearch } from '@/components/features/quests/search/quest-search.tsx'
import { NowAndNext } from '@/components/features/quests/board/now-and-next.tsx'
import { ScheduleGapRow } from '@/components/features/quests/board/schedule-gap-row.tsx'
import { PastQuests, type PastQuestsState } from '@/components/features/quests/board/past-quests.tsx'
import { LongRunningQuests } from '@/components/features/quests/board/long-running-quests.tsx'
import { useListQuestsV1GuildsMeQuestsGet } from '@/api/nexuscore/quests/quests.ts'
import { REGULAR_QUEST_LIST_PARAMS } from '@/config/quests/constants.ts'
import { useQuestBoardStats } from '@/hooks/use-quest-board-stats.ts'
import { InfoTabs, TabLine, TabSegments, type TabSegment } from '@/components/admin/info-tabs.tsx'
import { getQuestLifecycle } from '@/lib/quest-lifecycle.ts'
import type { QuestOut, QuestStatisticsOut } from '@/api/nexuscore/model'
import { countNeedingAttention, findRerunSuggestion, findScheduleGap, getQuestFlags, getRotationQuests, isLongRunning } from '@/lib/quest-board.ts'

const boardSearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the defaults instead of erroring.
    tab: z.enum(['past', 'now', 'long']).optional().catch(undefined),
    show: z.enum(['all', 'attention', 'live', 'scheduled']).optional().catch(undefined),
    year: z.string().optional().catch(undefined),
    type: z.string().optional().catch(undefined),
    sort: z.enum(['newest', 'rate', 'accepts']).optional().catch(undefined),
})

type BoardSearch = z.infer<typeof boardSearchSchema>

export const Route = createFileRoute('/admin/quests/')({
    validateSearch: (search) => boardSearchSchema.parse(search),
    staticData: {
        pageTitle: 'Quests',
        headerActions: (
            <>
                <QuestSearch />
                <NewQuestButton />
            </>
        ),
    },
    component: QuestBoardPage,
})

function BoardSkeleton() {
    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl" />
                ))}
            </div>
            <Skeleton className="h-96 w-full rounded-xl" />
        </div>
    )
}

function QuestBoardPage() {
    const { data: quests, isLoading, isError, error, refetch } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS)
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const { statsById } = useQuestBoardStats(quests)

    function onChange(updates: Partial<BoardSearch>) {
        navigate({ search: (prev) => ({ ...prev, ...updates }), replace: true })
    }

    const { current, longRunning, past, live, scheduled } = useMemo(() => {
        const list = quests ?? []
        const notEnded = list.filter((quest) => getQuestLifecycle(quest) !== 'expired')
        // Long-running quests are always available; the timeline, attention count and gap check are for the rotation.
        const current = getRotationQuests(list)
        return {
            current,
            longRunning: notEnded.filter(isLongRunning),
            past: list.filter((quest) => getQuestLifecycle(quest) === 'expired'),
            live: current.filter((quest) => getQuestLifecycle(quest) === 'active').length,
            scheduled: current.filter((quest) => getQuestLifecycle(quest) === 'scheduled').length,
        }
    }, [quests])

    const gap = useMemo(() => findScheduleGap(current), [current])
    const suggestion = useMemo(() => (gap ? findRerunSuggestion(quests ?? [], gap.from) : null), [gap, quests])
    const attention = countNeedingAttention(current, statsById)
    const show = search.show ?? 'all'

    const pastState: PastQuestsState = {
        // Default to the year of the latest ended quest, so early January doesn't open on an empty year.
        year: search.year ?? (past.length > 0 ? String(Math.max(...past.map((quest) => new Date(quest.start_time).getFullYear()))) : 'all'),
        type: search.type ?? 'all',
        sort: search.sort ?? 'newest',
    }

    if (isError) {
        return (
            <div className="flex h-[60vh] items-center justify-center p-6">
                <Alert variant="destructive" className="max-w-md bg-destructive/5">
                    <WarningCircleIcon />
                    <AlertTitle>Couldn't load quests</AlertTitle>
                    <AlertDescription>
                        <p>{error instanceof Error ? error.message : 'Something went wrong.'}</p>
                        <Button size="sm" variant="outline" className="mt-2" onClick={() => refetch()}>
                            Try again
                        </Button>
                    </AlertDescription>
                </Alert>
            </div>
        )
    }

    if (isLoading) return <BoardSkeleton />

    if ((quests?.length ?? 0) === 0) {
        return (
            <Empty className="h-[70vh]">
                <EmptyHeader>
                    <EmptyMedia variant="icon"><ScrollIcon /></EmptyMedia>
                    <EmptyTitle>No quests yet</EmptyTitle>
                    <EmptyDescription>Create the first one and it will show up here, on the schedule.</EmptyDescription>
                </EmptyHeader>
                <NewQuestButton />
            </Empty>
        )
    }

    const tab = search.tab ?? 'now'
    const pastYear = pastState.year === 'all' ? null : pastState.year

    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <InfoTabs
                label="Quest board sections"
                layout="fill"
                value={tab}
                onValueChange={(next) => onChange({ tab: next === 'now' ? undefined : next })}
                tabs={[
                    {
                        value: 'past',
                        icon: <ClockCounterClockwiseIcon />,
                        label: 'Past',
                        count: past.length,
                        summary: pastYear
                            ? `${past.filter((quest) => new Date(quest.start_time).getFullYear() === Number(pastYear)).length} ended in ${pastYear}`
                            : 'Every year',
                        indicator: <TabLine fade="left" />,
                    },
                    {
                        value: 'now',
                        icon: <SunHorizonIcon />,
                        label: 'Now and next',
                        count: current.length,
                        summary: (
                            <span className="inline-flex flex-wrap items-center gap-x-2">
                                <span className="size-1.5 rounded-full bg-green-500" aria-hidden="true" /> {live} live
                                <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden="true" /> {scheduled} scheduled
                                {attention > 0 && <span className="text-amber-500">· {attention} need attention</span>}
                            </span>
                        ),
                        indicator: <NowAndNextLine quests={current} statsById={statsById} gap={Boolean(gap)} />,
                    },
                    {
                        value: 'long',
                        icon: <InfinityIcon />,
                        label: 'Long-running',
                        count: longRunning.length,
                        summary: 'Run longer than 90 days',
                        indicator: <TabLine fade="right" />,
                    },
                ]}
            >
                {tab === 'now' && (
                    <NowAndNext
                        quests={current}
                        statsById={statsById}
                        filter={show}
                        onFilterChange={(value) => onChange({ show: value === 'all' ? undefined : value })}
                        footer={gap && (show === 'all' || show === 'attention') ? <ScheduleGapRow gap={gap} suggestion={suggestion} /> : null}
                        extraAttention={gap ? 1 : 0}
                    />
                )}
                {tab === 'long' && <LongRunningQuests quests={longRunning} statsById={statsById} />}
                {tab === 'past' && (
                    <PastQuests
                        quests={past}
                        state={pastState}
                        onChange={(updates) =>
                            onChange({
                                ...updates,
                                // Keep the URL short: defaults are left out.
                                ...(updates.type !== undefined && { type: updates.type === 'all' ? undefined : updates.type }),
                                ...(updates.sort !== undefined && { sort: updates.sort === 'newest' ? undefined : updates.sort }),
                            })
                        }
                    />
                )}
            </InfoTabs>
        </div>
    )
}

/**
 * The Now and next tab's line: one segment per quest in start order, a tick
 * for today, red or amber where a quest has a problem, and a hatched end when
 * nothing is planned.
 */
function NowAndNextLine({ quests, statsById, gap }: { quests: QuestOut[]; statsById: Map<number, QuestStatisticsOut>; gap: boolean }) {
    const ordered = [...quests].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
    const segments: TabSegment[] = ordered.map((quest) => {
        const flags = getQuestFlags(quest, statsById.get(quest.quest_id))
        const live = getQuestLifecycle(quest) === 'active'
        const tone = flags.some((flag) => flag.kind === 'bad') ? 'red' : flags.length ? 'amber' : live ? 'green' : 'grey'
        return { tone, label: flags[0] ? `${quest.title}: ${flags[0].text}` : quest.title }
    })
    if (gap) segments.push({ tone: 'amber', hatched: true, label: 'Nothing planned' })
    const today = ordered.filter((quest) => getQuestLifecycle(quest) === 'active').length
    return <TabSegments segments={segments} marker={today} />
}
