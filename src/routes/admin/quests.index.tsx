import { useMemo } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ScrollIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { NewQuestButton } from '@/components/features/quests/editor/new-quest-button.tsx'
import { QuestSearch } from '@/components/features/quests/search/quest-search.tsx'
import { BoardStats } from '@/components/features/quests/board/board-stats.tsx'
import { QuestSectionsNav } from '@/components/features/quests/board/quest-sections-nav.tsx'
import { NowAndNext } from '@/components/features/quests/board/now-and-next.tsx'
import { ScheduleGapRow } from '@/components/features/quests/board/schedule-gap-row.tsx'
import { PastQuests, type PastQuestsState } from '@/components/features/quests/board/past-quests.tsx'
import { LongRunningQuests } from '@/components/features/quests/board/long-running-quests.tsx'
import { useListQuestsV1GuildsMeQuestsGet } from '@/api/nexuscore/quests/quests.ts'
import { REGULAR_QUEST_LIST_PARAMS } from '@/config/quests/constants.ts'
import { useQuestBoardStats } from '@/hooks/use-quest-board-stats.ts'
import { getQuestLifecycle } from '@/lib/quest-lifecycle.ts'
import { findRerunSuggestion, findScheduleGap, getQuestFlags, isLongRunning } from '@/lib/quest-board.ts'

const boardSearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the defaults instead of erroring.
    show: z.enum(['all', 'attention', 'live', 'scheduled']).optional().catch(undefined),
    year: z.string().optional().catch(undefined),
    type: z.string().optional().catch(undefined),
    sort: z.enum(['newest', 'rate', 'accepts']).optional().catch(undefined),
})

type BoardSearch = z.infer<typeof boardSearchSchema>

export const Route = createFileRoute('/admin/quests/')({
    validateSearch: (search) => boardSearchSchema.parse(search),
    staticData: {
        pageTitle: <QuestSectionsNav />,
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
        <div className="mx-auto flex max-w-[86rem] flex-col gap-6 px-4 py-6 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-5">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-11 w-44" />
                    <Skeleton className="h-5 w-64" />
                </div>
                <div className="grid w-full grid-cols-3 gap-2 sm:gap-3 lg:flex lg:w-auto">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton key={index} className="h-[58px] rounded-xl lg:w-48" />
                    ))}
                </div>
            </div>
            <Skeleton className="h-96 w-full rounded-2xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
        </div>
    )
}

function QuestBoardPage() {
    const { data: quests, isLoading, isError, error, refetch } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS)
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const { statsById, summary, isLoading: statsLoading } = useQuestBoardStats(quests)

    function onChange(updates: Partial<BoardSearch>) {
        navigate({ search: (prev) => ({ ...prev, ...updates }), replace: true })
    }

    const { current, longRunning, past, live, scheduled } = useMemo(() => {
        const list = quests ?? []
        const notEnded = list.filter((quest) => getQuestLifecycle(quest) !== 'expired')
        // Long-running quests are always available; the timeline, attention count and gap check are for the rotation.
        const current = notEnded.filter((quest) => !isLongRunning(quest))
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
    const flagged = current.filter((quest) => getQuestFlags(quest, statsById.get(quest.quest_id)).length > 0).length
    const attention = flagged + (gap ? 1 : 0)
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

    return (
        <div className="mx-auto flex max-w-[86rem] flex-col gap-6 px-4 py-6 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-5">
                <div>
                    <h1 className="font-almendra text-4xl leading-none">Quests</h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                        {live} live, {scheduled} scheduled
                        {longRunning.length > 0 && `, ${longRunning.length} long-running`}.{' '}
                        {attention > 0 && (
                            <button
                                type="button"
                                onClick={() => onChange({ show: 'attention' })}
                                className="font-semibold text-rose-700 underline underline-offset-4 dark:text-rose-300"
                            >
                                {attention} {attention === 1 ? 'needs' : 'need'} your attention.
                            </button>
                        )}
                    </p>
                </div>
                <BoardStats summary={summary} isLoading={statsLoading} />
            </div>

            <NowAndNext
                quests={current}
                statsById={statsById}
                filter={show}
                onFilterChange={(value) => onChange({ show: value === 'all' ? undefined : value })}
                footer={gap && (show === 'all' || show === 'attention') ? <ScheduleGapRow gap={gap} suggestion={suggestion} /> : null}
                extraAttention={gap ? 1 : 0}
            />

            {longRunning.length > 0 && <LongRunningQuests quests={longRunning} statsById={statsById} />}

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
        </div>
    )
}
