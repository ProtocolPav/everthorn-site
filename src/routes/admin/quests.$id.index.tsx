import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { toast } from 'sonner'
import { ChartBarIcon, ListChecksIcon, UsersThreeIcon, WarningCircleIcon } from '@phosphor-icons/react'
import {
    useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
    useGetQuestV1GuildsMeQuestsQuestIdGet,
    useListQuestsV1GuildsMeQuestsGet,
} from '@/api/nexuscore/quests/quests'
import { REGULAR_QUEST_LIST_PARAMS } from '@/components/features/quests/config/constants.ts'
import { useQuestBoardStats } from '@/components/features/quests/hooks/use-quest-board-stats.ts'
import { QuestBreadcrumb } from '@/components/features/quests/page/quest-breadcrumb'
import { QuestPageActions, QuestPageHeader } from '@/components/features/quests/page/quest-page-header.tsx'
import { QuestSummary } from '@/components/features/quests/page/quest-summary.tsx'
import { QuestDetails } from '@/components/features/quests/page/quest-details.tsx'
import { PLAYER_STATUS_FILTERS, QuestPlayersTable } from '@/components/features/quests/players/quest-players-table.tsx'
import { PlayerProgressSheet } from '@/components/features/quests/players/player-progress-sheet.tsx'
import { QuestResults } from '@/components/features/quests/page/quest-results.tsx'
import { AddPlayerDialog } from '@/components/features/quests/players/add-player-dialog.tsx'
import { UnloadedPlayersNote } from '@/components/features/quests/players/unloaded-players-note.tsx'
import { useQuestEditor } from '@/components/features/quests/editor/quest-editor-dialog.tsx'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useQuestActions } from '@/components/features/quests/hooks/use-quest-actions.ts'
import { useQuestPlayers, type BatchResult } from '@/components/features/quests/hooks/use-quest-players.ts'
import { getQuestLifecycle } from '@/components/features/quests/lib/quest-lifecycle'
import { completeProgress, endProgress, getPlayerQuestState, resetProgress, type PlayerQuestState } from '@/components/features/quests/lib/quest-progress-edit.ts'
import { getApiErrorMessage } from '@/lib/nexuscore-errors.ts'
import { formatShortDuration } from '@/lib/format.ts'
import { objectiveShortLabel } from '@/components/features/quests/lib/quest-progress-edit.ts'
import { ComingSoonBanner } from '@/components/admin/coming-soon.tsx'
import { InfoTabs, TabLine, TabSegments, TabStacked, type TabSegment } from '@/components/admin/info-tabs.tsx'
import type { QuestFlagFix } from '@/components/features/quests/lib/quest-board.ts'
import type { QuestOut, QuestStatisticsOut } from '@/api/nexuscore/model'
import type { QuestPlayer } from '@/components/features/quests/hooks/use-quest-players.ts'

const questSearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the defaults instead of erroring.
    tab: z.enum(['players', 'results', 'activity']).optional().catch(undefined),
    /** The player whose progress panel is open. */
    player: z.coerce.number().optional().catch(undefined),
    /** The Players tab's status filter and search. */
    status: z.enum(PLAYER_STATUS_FILTERS).optional().catch(undefined),
    q: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/admin/quests/$id/')({
    validateSearch: (search) => questSearchSchema.parse(search),
    staticData: {
        pageTitle: <QuestBreadcrumb />,
        headerActions: <QuestPageActions />,
    },
    component: QuestPage,
})

function QuestPage() {
    const { id } = Route.useParams()
    const questQuery = useGetQuestV1GuildsMeQuestsQuestIdGet(parseInt(id, 10))
    const quest = questQuery.data

    if (questQuery.isError) {
        return (
            <div className="flex h-[60vh] items-center justify-center p-6">
                <Alert variant="destructive" className="max-w-md bg-destructive/5">
                    <WarningCircleIcon />
                    <AlertTitle>Couldn't load this quest</AlertTitle>
                    <AlertDescription>
                        <p>{questQuery.error instanceof Error ? questQuery.error.message : 'Something went wrong.'}</p>
                        <Button size="sm" variant="outline" className="mt-2" onClick={() => questQuery.refetch()}>
                            Try again
                        </Button>
                    </AlertDescription>
                </Alert>
            </div>
        )
    }

    if (!quest) {
        return (
            <div className="flex flex-col gap-2 p-2 md:p-4">
                <Skeleton className="h-36 w-full rounded-xl" />
                <Skeleton className="h-[5.5rem] w-full rounded-xl" />
                <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <Skeleton className="h-96 w-full rounded-xl" />
                    <Skeleton className="h-96 w-full rounded-xl" />
                </div>
            </div>
        )
    }

    return <QuestPageContent quest={quest} />
}

function QuestPageContent({ quest }: { quest: QuestOut }) {
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const { openEditor } = useQuestEditor()
    const { extend } = useQuestActions(quest)
    const statsQuery = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(quest.quest_id)
    const playersQuery = useQuestPlayers(quest)
    const { players, saveProgress, updateMany } = playersQuery
    const { data: allQuests } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS)
    const { summary } = useQuestBoardStats(allQuests)

    const lifecycle = getQuestLifecycle(quest)
    // An ended quest is mostly looked at for its results; a running one for its players.
    const tab = search.tab ?? (lifecycle === 'expired' ? 'results' : 'players')

    function setSearch(updates: Partial<typeof search>) {
        navigate({ search: (prev) => ({ ...prev, ...updates }), replace: true })
    }

    function handleFix(fix: QuestFlagFix) {
        if (fix === 'extend') extend()
        else if (fix === 'results') setSearch({ tab: 'results' })
        else openEditor({ kind: 'edit', questId: quest.quest_id })
    }

    const now = () => new Date().toISOString()
    const count = (total: number) => `${total} ${total === 1 ? 'player' : 'players'}`

    /** Runs a bulk edit and says how it went. Finished progress is final in nexuscore, so it's skipped. */
    async function runBatch(run: Promise<BatchResult>, done: (players: string) => string) {
        const { saved, skipped, failed } = await run
        const notes = [
            skipped > 0 && `${count(skipped)} already finished, left as they were`,
            failed > 0 && `${count(failed)} couldn't be saved`,
        ].filter(Boolean).join('. ')

        if (saved === 0 && failed === 0) toast.info('Nothing to change', { description: notes })
        else if (failed > 0) toast.error(saved > 0 ? done(count(saved)) : 'Nothing was saved', { description: notes })
        else toast.success(done(count(saved)), { description: notes || undefined })
    }

    const stats = statsQuery.data

    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <QuestPageHeader quest={quest} stats={stats} onFix={handleFix} />
            <QuestSummary
                quest={quest}
                stats={stats}
                isLoading={statsQuery.isLoading}
                averageRate={summary && summary.current.accepts > 0 ? summary.current.finishRate : null}
            />

            <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <InfoTabs
                    label="Quest sections"
                    layout="fill"
                    value={tab}
                    onValueChange={(value) => setSearch({ tab: value })}
                    tabs={[
                        {
                            value: 'players',
                            icon: <UsersThreeIcon />,
                            label: 'Players',
                            count: players.length,
                            summary: <PlayersSummary players={players} />,
                            indicator: <PlayersLine players={players} />,
                        },
                        {
                            value: 'results',
                            icon: <ChartBarIcon />,
                            label: 'Results',
                            summary: <ResultsSummary quest={quest} stats={stats} />,
                            indicator: <ResultsLine stats={stats} />,
                        },
                        {
                            value: 'activity',
                            icon: <ListChecksIcon />,
                            label: 'Activity',
                            comingSoon: true,
                            summary: 'Who did what, and when',
                            indicator: <TabLine />,
                        },
                    ]}
                >
                    {tab === 'players' && (
                        <div className="flex flex-col gap-2">
                            {lifecycle !== 'scheduled' && playersQuery.isError && (
                                <Alert variant="destructive" className="bg-destructive/5">
                                    <WarningCircleIcon />
                                    <AlertTitle>Couldn't load the member list</AlertTitle>
                                    <AlertDescription>
                                        Without it, nobody on this quest can be shown.
                                        <Button size="sm" variant="outline" className="mt-2" onClick={playersQuery.refetch}>
                                            Try again
                                        </Button>
                                    </AlertDescription>
                                </Alert>
                            )}
                            {lifecycle !== 'scheduled' && !playersQuery.isError && playersQuery.unloaded.length > 0 && (
                                <UnloadedPlayersNote unloaded={playersQuery.unloaded} onRetry={playersQuery.refetch} />
                            )}
                            {playersQuery.isLoading && lifecycle !== 'scheduled' ? (
                                <Skeleton className="h-96 w-full rounded-xl" />
                            ) : (
                                <QuestPlayersTable
                                    quest={quest}
                                    players={lifecycle === 'scheduled' ? [] : players}
                                    emptyMessage={
                                        lifecycle === 'scheduled'
                                            ? 'Players can accept this quest once it opens. They will show up here.'
                                            : playersQuery.unloaded.length > 0
                                              ? 'Nobody we could check has accepted this quest yet.'
                                              : undefined
                                    }
                                    filter={search.status ?? 'all'}
                                    query={search.q ?? ''}
                                    onFilterChange={(status) => setSearch({ status: status === 'all' ? undefined : status })}
                                    onQueryChange={(q) => setSearch({ q: q || undefined })}
                                    addPlayer={lifecycle === 'active' ? <AddPlayerDialog quest={quest} playerIds={players.map((p) => p.thorny_id)} /> : undefined}
                                    onOpenPlayer={(thornyId) => setSearch({ player: thornyId })}
                                    onMarkFinished={(ids) =>
                                        runBatch(updateMany(ids, (progress) => completeProgress(quest, progress, now())), (n) => `${n} marked finished`)
                                    }
                                    onReset={(ids) => runBatch(updateMany(ids, resetProgress), (n) => `Progress reset for ${n}`)}
                                    onRemove={(ids) =>
                                        runBatch(updateMany(ids, (progress) => endProgress(progress, 'abandoned', now())), (n) => `${n} removed from the quest`)
                                    }
                                />
                            )}
                        </div>
                    )}
                    {tab === 'results' &&
                        (statsQuery.isLoading ? (
                            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                                <Skeleton className="h-80 rounded-xl" />
                                <Skeleton className="h-80 rounded-xl" />
                            </div>
                        ) : statsQuery.isError || !stats ? (
                            <Alert variant="destructive" className="max-w-md bg-destructive/5">
                                <WarningCircleIcon />
                                <AlertTitle>Couldn't load the results</AlertTitle>
                                <AlertDescription>
                                    <Button size="sm" variant="outline" className="mt-2" onClick={() => statsQuery.refetch()}>
                                        Try again
                                    </Button>
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <QuestResults stats={stats} quest={quest} />
                        ))}
                    {tab === 'activity' && (
                        <ComingSoonBanner
                            description="A feed of everything on this quest: who accepted, progress on each objective, deaths, finishes and drops, and staff edits with who made them. NexusCore needs to record quest events first."
                            request="#01-quest-activity-feed"
                        />
                    )}
                </InfoTabs>

                <QuestDetails quest={quest} />
            </div>

            <PlayerProgressSheet
                quest={quest}
                players={players}
                thornyId={search.player ?? null}
                onSelect={(thornyId) => setSearch({ player: thornyId ?? undefined })}
                onSave={async (thornyId, progress) => {
                    try {
                        const saved = await saveProgress(thornyId, progress)
                        toast.success('Progress saved')
                        return saved
                    } catch (error) {
                        toast.error("Couldn't save progress", { description: getApiErrorMessage(error, 'Try again in a moment.') })
                        return null
                    }
                }}
                onRemove={async (thornyId) => {
                    const player = players.find((p) => p.thorny_id === thornyId)
                    if (!player) return
                    try {
                        await saveProgress(thornyId, endProgress(player.progress, 'abandoned', now()))
                        toast.success('Player removed from the quest')
                        setSearch({ player: undefined })
                    } catch (error) {
                        toast.error("Couldn't remove the player", { description: getApiErrorMessage(error, 'Try again in a moment.') })
                    }
                }}
            />
        </div>
    )
}

/** "9 playing · 12 finished · 4 failed or dropped", with a dot in each group's colour. */
function PlayersSummary({ players }: { players: QuestPlayer[] }) {
    const count = (state: PlayerQuestState) => players.filter((player) => getPlayerQuestState(player.progress) === state).length
    const ended = count('failed') + count('abandoned')
    if (players.length === 0) return <>Nobody yet</>
    return (
        <span className="flex min-w-0 items-center gap-x-1.5 overflow-hidden whitespace-nowrap">
            <span className="size-1.5 shrink-0 rounded-full bg-sky-500" aria-hidden="true" /> {count('active')} playing
            <span className="ml-1 size-1.5 shrink-0 rounded-full bg-green-500" aria-hidden="true" /> {count('completed')} finished
            {ended > 0 && (
                <>
                    <span className="ml-1 size-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                    <span className="truncate">{ended} failed or dropped</span>
                </>
            )}
        </span>
    )
}

/** How everyone on the quest splits: finished, playing, not started, failed and dropped. */
function PlayersLine({ players }: { players: QuestPlayer[] }) {
    const count = (state: PlayerQuestState) => players.filter((player) => getPlayerQuestState(player.progress) === state).length
    if (players.length === 0) return <TabLine />
    return (
        <TabStacked
            parts={[
                { value: count('completed'), tone: 'green', label: 'Finished' },
                { value: count('active'), tone: 'sky', label: 'Playing' },
                { value: count('pending'), tone: 'grey', label: 'Not started' },
                { value: count('failed'), tone: 'red', label: 'Failed' },
                { value: count('abandoned'), tone: 'grey', label: 'Dropped' },
            ]}
        />
    )
}

/** The objective that loses the most players compared with the step before it. */
function worstStep(stats: QuestStatisticsOut | undefined) {
    if (!stats || stats.total_accepts === 0) return null
    const objectives = [...stats.objectives].sort((a, b) => a.order_index - b.order_index)
    let worst: { id: number; lost: number } | null = null
    let previous = stats.total_started
    for (const objective of objectives) {
        const lost = previous - objective.players_completed
        if (lost > 0 && (!worst || lost > worst.lost)) worst = { id: objective.objective_id, lost }
        previous = objective.players_completed
    }
    return worst
}

function ResultsSummary({ quest, stats }: { quest: QuestOut; stats: QuestStatisticsOut | undefined }) {
    if (!stats || stats.total_accepts === 0) return <>Once players accept it</>
    const worst = worstStep(stats)
    const objective = worst ? quest.objectives.find((o) => o.objective_id === worst.id) : null
    const median = stats.median_completion_time_seconds
    return (
        <span className="truncate">
            {median != null ? `Median ${formatShortDuration(median)}` : 'Nobody finished yet'}
            {objective && (
                <>
                    {' · most stop at '}
                    <span className="text-red-500">{objectiveShortLabel(objective)}</span>
                </>
            )}
        </span>
    )
}

/** One segment per objective, with the step that loses the most players in red. */
function ResultsLine({ stats }: { stats: QuestStatisticsOut | undefined }) {
    if (!stats || stats.objectives.length === 0) return <TabLine />
    const worst = worstStep(stats)
    const segments: TabSegment[] = [...stats.objectives]
        .sort((a, b) => a.order_index - b.order_index)
        .map((objective, index) => ({
            tone: worst?.id === objective.objective_id ? 'red' : 'grey',
            label: `${index + 1}. ${objective.description}: ${objective.players_completed} finished it`,
        }))
    return <TabSegments segments={segments} />
}
