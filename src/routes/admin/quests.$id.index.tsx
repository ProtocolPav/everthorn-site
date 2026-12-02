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
import { PreviewNotice } from '@/components/features/quests/hub/preview-notice'
import { AddPlayerDialog } from '@/components/features/quests/hub/add-player-dialog'
import { useQuestEditor } from '@/components/features/quests/editor/quest-editor-dialog.tsx'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useQuestActions } from '@/hooks/use-quest-actions.ts'
import { useQuestPlayers } from '@/hooks/use-quest-players.ts'
import { getQuestLifecycle } from '@/lib/quest-lifecycle'
import { completeProgress, resetProgress } from '@/lib/quest-progress-edit.ts'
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
                <Skeleton className="h-[92px] w-full rounded-xl" />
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
    const { players, saveProgress, updateMany, remove, restore } = useQuestPlayers(quest)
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

    /** Applies a change to the player list with an Undo toast. */
    function withUndo(change: () => void, message: string) {
        const before = players
        change()
        toast.success(message, { action: { label: 'Undo', onClick: () => restore(before) } })
    }

    const now = () => new Date().toISOString()
    const count = (ids: number[]) => `${ids.length} ${ids.length === 1 ? 'player' : 'players'}`

    return (
        <div className="mx-auto flex max-w-[86rem] flex-col gap-5 px-4 py-7 sm:px-8">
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
                                    '-mb-px h-11 border-b-2 border-transparent px-4 text-[15px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                                    tab === value && 'border-foreground font-bold text-foreground',
                                )}
                            >
                                {label}
                                {total !== null && <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">{total}</span>}
                            </button>
                        ))}
                    </div>

                    {tab === 'players' ? (
                        <div role="tabpanel" aria-label="Players" className="flex flex-col gap-3">
                            <PreviewNotice>
                                Player progress is preview data until nexuscore can list a quest's players. Edits here last until you
                                leave the page and aren't sent to the game.
                            </PreviewNotice>
                            <QuestPlayersTable
                                quest={quest}
                                players={lifecycle === 'scheduled' ? [] : players}
                                emptyMessage={
                                    lifecycle === 'scheduled'
                                        ? 'Players can accept this quest once it opens. They will show up here.'
                                        : undefined
                                }
                                addPlayer={lifecycle === 'active' ? <AddPlayerDialog quest={quest} /> : undefined}
                                onOpenPlayer={(thornyId) => setSearch({ player: thornyId })}
                                onMarkFinished={(ids) =>
                                    withUndo(() => updateMany(ids, (progress) => completeProgress(quest, progress, now())), `${count(ids)} marked finished`)
                                }
                                onReset={(ids) => withUndo(() => updateMany(ids, resetProgress), `Progress reset for ${count(ids)}`)}
                                onRemove={(ids) => withUndo(() => remove(ids), `${count(ids)} removed from the quest`)}
                            />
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
                onSave={(thornyId, progress) => {
                    saveProgress(thornyId, progress)
                    toast.success('Progress saved')
                }}
                onRemove={(thornyId) => {
                    withUndo(() => remove([thornyId]), 'Player removed from the quest')
                    setSearch({ player: undefined })
                }}
            />
        </div>
    )
}
