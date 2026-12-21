import { useCallback, useMemo } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import {
    getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryKey,
    getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryOptions,
    invalidateGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
    partialUpdateQuestProgressV1GuildsMeQuestsProgressProgressIdPatch,
} from '@/api/nexuscore/quests/quests.ts'
import { getUserDisplayName, useGuildUsers } from '@/hooks/use-guild-users.ts'
import { isProgressFinished } from '@/components/features/quests/lib/quest-lifecycle.ts'
import { playerFromUser, type AdminPlayer } from '@/components/admin/player-row.tsx'
import type { QuestOut, QuestProgressOut, QuestProgressUpdate } from '@/api/nexuscore/model'

export interface QuestPlayer {
    thorny_id: number
    /** Username, falling back to gamertag or ThornyID. */
    username: string
    gamertag: string | null
    role: string
    /** The player as the shared admin parts draw them: Minecraft head, patron ring. */
    player: AdminPlayer
    /** The latest attempt: the one the table shows and edits change. */
    progress: QuestProgressOut
    /** Every attempt at this quest, newest first. Admins can give a player more than one. */
    attempts: QuestProgressOut[]
}

/** What happened to a batch of edits. */
export interface BatchResult {
    saved: number
    /** Finished players, whose progress nexuscore won't change. */
    skipped: number
    failed: number
}

/** A member whose quest progress nexuscore wouldn't return, so they may be missing from the list. */
export interface UnloadedPlayer {
    thorny_id: number
    username: string
    /** What nexuscore said, for the tooltip. */
    error: string
}

interface QuestPlayers {
    players: QuestPlayer[]
    /** Members whose progress couldn't be loaded. Empty when everyone loaded. */
    unloaded: UnloadedPlayer[]
    isLoading: boolean
    /** The member list itself couldn't be loaded, so nobody can be shown. */
    isError: boolean
    refetch: () => void
    /** Saves one player's edited progress and returns nexuscore's copy. Throws if nexuscore refuses. */
    saveProgress: (thornyId: number, progress: QuestProgressOut) => Promise<QuestProgressOut>
    /** Applies the same edit to several players. Finished players are skipped. */
    updateMany: (thornyIds: number[], edit: (progress: QuestProgressOut) => QuestProgressOut) => Promise<BatchResult>
}

/** The player's attempts at the quest, newest first. */
function attemptsAt(progress: QuestProgressOut[] | undefined, questId: number): QuestProgressOut[] {
    return (progress ?? [])
        .filter((attempt) => attempt.quest_id === questId)
        .sort((a, b) => (a.accept_time < b.accept_time ? 1 : a.accept_time > b.accept_time ? -1 : b.progress_id - a.progress_id))
}

/**
 * The body that saves `progress` as it is. Objectives are always sent: nexuscore needs the list.
 * The quest's start time isn't sent: nexuscore reads it from the first objective's.
 */
function toUpdate(progress: QuestProgressOut): QuestProgressUpdate {
    return {
        status: progress.status,
        end_time: progress.end_time,
        objectives: progress.objectives.map((objective) => ({
            objective_id: objective.objective_id,
            status: objective.status,
            start_time: objective.start_time,
            end_time: objective.end_time,
            target_progress: objective.target_progress,
            customization_progress: objective.customization_progress,
        })),
    }
}

/**
 * The players on a quest and their progress.
 *
 * Nexuscore can't list a quest's progress directly yet, so this loads the
 * guild's users and then each user's progress, keeping those who accepted
 * the quest. Each user's progress is cached, so other quest pages reuse it.
 */
export function useQuestPlayers(quest: QuestOut | undefined): QuestPlayers {
    const queryClient = useQueryClient()
    const questId = quest?.quest_id
    const usersQuery = useGuildUsers()
    const users = usersQuery.data

    const progressQueries = useQueries({
        queries: (questId !== undefined ? (users ?? []) : []).map((user) =>
            getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryOptions(user.thorny_id),
        ),
    })

    // useQueries returns a new array every render; key the memo on the data it holds.
    const progressData = progressQueries.map((query) => query.data)
    // A fixed-size key for the memo below: the number of users changes once they load.
    const progressKey = progressQueries.map((query) => query.dataUpdatedAt).join(',')
    const progressLoading = progressQueries.some((query) => query.isLoading)
    const unloaded: UnloadedPlayer[] = (users ?? []).flatMap((user, index) => {
        const query = progressQueries[index]
        if (!query?.isError) return []
        const error = query.error instanceof Error ? query.error.message : String(query.error)
        return [{ thorny_id: user.thorny_id, username: getUserDisplayName(user), error }]
    })

    const players = useMemo(() => {
        if (!users || questId === undefined) return []

        return users.flatMap((user, index): QuestPlayer[] => {
            const attempts = attemptsAt(progressData[index], questId)
            const [progress] = attempts
            if (!progress) return []
            return [{
                thorny_id: user.thorny_id,
                username: getUserDisplayName(user),
                gamertag: user.username ? user.gamertag : null,
                role: user.role ?? 'Member',
                player: playerFromUser(user),
                progress,
                attempts,
            }]
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [users, questId, progressKey])

    /** Sends one player's progress and puts nexuscore's copy in the cache. */
    const save = useCallback(async (progress: QuestProgressOut) => {
        const saved = await partialUpdateQuestProgressV1GuildsMeQuestsProgressProgressIdPatch(progress.progress_id, toUpdate(progress))
        queryClient.setQueryData<QuestProgressOut[]>(
            getListQuestProgressV1GuildsMeQuestsProgressUserThornyIdGetQueryKey(saved.thorny_id),
            (current) => current?.map((attempt) => (attempt.progress_id === saved.progress_id ? saved : attempt)),
        )
        return saved
    }, [queryClient])

    const refreshStatistics = useCallback(() => {
        if (questId !== undefined) void invalidateGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(queryClient, questId)
    }, [queryClient, questId])

    const saveProgress = useCallback(async (_thornyId: number, progress: QuestProgressOut) => {
        const saved = await save(progress)
        refreshStatistics()
        return saved
    }, [save, refreshStatistics])

    const updateMany = useCallback(async (thornyIds: number[], edit: (progress: QuestProgressOut) => QuestProgressOut) => {
        const ids = new Set(thornyIds)
        const chosen = players.filter((player) => ids.has(player.thorny_id))
        const editable = chosen.filter((player) => !isProgressFinished(player.progress.status))

        const results = await Promise.allSettled(editable.map((player) => save(edit(player.progress))))
        refreshStatistics()

        const failed = results.filter((result) => result.status === 'rejected').length
        return { saved: results.length - failed, skipped: chosen.length - editable.length, failed }
    }, [players, save, refreshStatistics])

    const refetch = useCallback(() => {
        void usersQuery.refetch()
        progressQueries.filter((query) => query.isError).forEach((query) => void query.refetch())
    }, [usersQuery, progressQueries])

    return {
        players,
        unloaded,
        isLoading: usersQuery.isLoading || progressLoading,
        isError: usersQuery.isError,
        refetch,
        saveProgress,
        updateMany,
    }
}
