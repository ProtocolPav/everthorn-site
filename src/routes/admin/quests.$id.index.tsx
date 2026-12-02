import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { toast } from 'sonner'
import { WarningCircleIcon } from '@phosphor-icons/react'
import {
    useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
    useGetQuestV1GuildsMeQuestsQuestIdGet,
    useListQuestsV1GuildsMeQuestsGet,
} from '@/api/nexuscore/quests/quests'
import { REGULAR_QUEST_LIST_PARAMS } from '@/config/quests/constants.ts'
import { useQuestBoardStats } from '@/hooks/use-quest-board-stats.ts'
import { QuestBreadcrumb } from '@/components/features/quests/quest-breadcrumb'
import { QuestSearch } from '@/components/features/quests/search/quest-search.tsx'
import { QuestPageHeader } from '@/components/features/quests/page/quest-page-header.tsx'
import { QuestSummary } from '@/components/features/quests/page/quest-summary.tsx'
import { QuestDetails } from '@/components/features/quests/page/quest-details.tsx'
import { QuestPlayersTable } from '@/components/features/quests/players/quest-players-table.tsx'
import { PlayerProgressSheet } from '@/components/features/quests/players/player-progress-sheet.tsx'
import { QuestResults } from '@/components/features/quests/page/quest-results.tsx'
import { AddPlayerDialog } from '@/components/features/quests/hub/add-player-dialog'
import { useQuestEditor } from '@/components/features/quests/editor/quest-editor-dialog.tsx'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useQuestActions } from '@/hooks/use-quest-actions.ts'
import { useQuestPlayers, type BatchResult } from '@/hooks/use-quest-players.ts'
import { getQuestLifecycle } from '@/lib/quest-lifecycle'
import { completeProgress, endProgress, resetProgress } from '@/lib/quest-progress-edit.ts'
import { getApiErrorMessage } from '@/lib/nexuscore-errors.ts'
import { cn } from '@/lib/utils.ts'
import type { QuestFlagFix } from '@/lib/quest-board.ts'
import type { QuestOut } from '@/api/nexuscore/model'

const questSearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the defaults instead of erroring.
    tab: z.enum(['players', 'results']).optional().catch(undefined),
    /** The player whose progress panel is open. */
    player: z.coerce.number().optional().catch(undefined),
})

export const Route = createFileRoute('/admin/quests/$id/')({
    validateSearch: (search) => questSearchSchema.parse(search),
    staticData: {
        pageTitle: <QuestBreadcrumb />,
        headerActions: <QuestSearch />,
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
            <div className="mx-auto flex max-w-[86rem] flex-col gap-5 px-4 py-7 sm:px-8">
                <Skeleton className="h-12 w-2/3 max-w-xl" />
                <Skeleton className="h-5 w-full max-w-2xl" />
                <Skeleton className="h-[78px] w-full rounded-xl" />
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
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

    return (
        <div className="mx-auto flex max-w-[86rem] flex-col gap-4 px-4 py-6 sm:px-8">
            <QuestPageHeader quest={quest} />
            <QuestSummary
                quest={quest}
                stats={statsQuery.data}
                isLoading={statsQuery.isLoading}
                averageRate={summary && summary.current.accepts > 0 ? summary.current.finishRate : null}
                onFix={handleFix}
            />

            <div className="flex flex-wrap items-start gap-5">
                <div className="flex min-w-0 flex-[999_1_40rem] flex-col gap-3.5">
                    <div role="tablist" aria-label="Quest views" className="flex gap-1 border-b">
                        {(
                            [
                                ['players', 'Players', players.length],
                                ['results', 'Results', null],
                            ] as const
                        ).map(([value, label, total]) => (
                            <button
                                key={value}
                                type="button"
                                role="tab"
                                aria-selected={tab === value}
                                onClick={() => setSearch({ tab: value })}
                                className={cn(
                                    '-mb-px h-9 border-b-2 border-transparent px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                                    tab === value && 'border-foreground font-semibold text-foreground',
                                )}
                            >
                                {label}
                                {total !== null && <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">{total}</span>}
                            </button>
                        ))}
                    </div>

                    {tab === 'players' ? (
                        <div role="tabpanel" aria-label="Players" className="flex flex-col gap-3">
                            {playersQuery.isError && (
                                <Alert variant="destructive" className="bg-destructive/5">
                                    <WarningCircleIcon />
                                    <AlertTitle>Some players couldn't be loaded</AlertTitle>
                                    <AlertDescription>
                                        The list may be missing people.
                                        <Button size="sm" variant="outline" className="mt-2" onClick={playersQuery.refetch}>
                                            Try again
                                        </Button>
                                    </AlertDescription>
                                </Alert>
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
                                        : undefined
                                }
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
                    ) : (
                        <div role="tabpanel" aria-label="Results">
                            {statsQuery.isLoading ? (
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <Skeleton className="h-80 rounded-xl" />
                                    <Skeleton className="h-80 rounded-xl" />
                                </div>
                            ) : statsQuery.isError || !statsQuery.data ? (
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
                                <QuestResults stats={statsQuery.data} quest={quest} />
                            )}
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-[1_1_18rem] lg:max-w-80">
                    <QuestDetails quest={quest} />
                </div>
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
