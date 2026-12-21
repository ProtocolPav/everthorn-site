import { useEffect, useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
    getListQuestsV1GuildsMeQuestsGetQueryKey,
    listQuestsV1GuildsMeQuestsGet,
} from '@/api/nexuscore/quests/quests.ts'
import type { ListQuestsV1GuildsMeQuestsGetParams, QuestOut } from '@/api/nexuscore/model'

/** NexusCore's largest page of quests, and its default. */
const PAGE_SIZE = 100

/**
 * Every quest that matches `params`, however many there are.
 *
 * NexusCore returns quests a page at a time (100 by default, newest id first),
 * so a single list call misses older quests once there are more than a page.
 * This fetches page after page until one comes back short, and returns them
 * all as one list. The key starts with the plain list's key, so invalidating
 * the quest list refreshes this too.
 */
export function useAllQuests(params: ListQuestsV1GuildsMeQuestsGetParams = {}, { enabled = true }: { enabled?: boolean } = {}) {
    const query = useInfiniteQuery({
        queryKey: [...getListQuestsV1GuildsMeQuestsGetQueryKey(params), 'all'],
        queryFn: ({ pageParam, signal }) =>
            listQuestsV1GuildsMeQuestsGet({ ...params, page: pageParam, page_size: PAGE_SIZE }, { signal }),
        initialPageParam: 1,
        getNextPageParam: (lastPage: QuestOut[], pages) => (lastPage.length === PAGE_SIZE ? pages.length + 1 : undefined),
        enabled,
    })

    const { hasNextPage, isFetchingNextPage, fetchNextPage, isError } = query
    useEffect(() => {
        if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage()
    }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage])

    const data = useMemo(() => {
        if (!query.data) return undefined
        // A quest created while paging shifts the pages by one; keep the first copy of each.
        const seen = new Set<number>()
        return query.data.pages.flat().filter((quest) => !seen.has(quest.quest_id) && seen.add(quest.quest_id))
    }, [query.data])

    return {
        data,
        /** True until the first page is in. Later pages fill in while the list is already shown. */
        isLoading: query.isLoading,
        /** True while older pages are still coming in. */
        isLoadingMore: hasNextPage || isFetchingNextPage,
        isError,
        error: query.error,
        refetch: query.refetch,
    }
}
