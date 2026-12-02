import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listUsersV1GuildsMeUsersGet, useListUsersV1GuildsMeUsersGet } from '@/api/nexuscore/users/users.ts'
import type { ListUsersV1GuildsMeUsersGetParams, UserOut } from '@/api/nexuscore/model'

/** The most a single list request can return. */
const PAGE_SIZE = 100

/** Asks for every page of a users list, following `next_cursor` to the end. */
async function fetchAllUsers(params: Omit<ListUsersV1GuildsMeUsersGetParams, 'limit' | 'cursor'>, signal?: AbortSignal) {
    const users: UserOut[] = []
    let cursor: string | undefined

    do {
        const page = await listUsersV1GuildsMeUsersGet({ ...params, limit: PAGE_SIZE, cursor }, { signal })
        users.push(...page.items)
        cursor = page.next_cursor ?? undefined
    } while (cursor)

    return users
}

/** Everyone still in the guild, in ThornyID order. */
export function useGuildUsers() {
    return useQuery({
        queryKey: ['/v1/guilds/me/users', 'all'],
        queryFn: ({ signal }) => fetchAllUsers({}, signal),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    })
}

/**
 * Guild members whose username, gamertag or whitelist name contains `search`,
 * for pickers. Returns nothing until something is typed.
 */
export function useUserSearch(search: string, limit = 20) {
    const term = search.trim()

    return useListUsersV1GuildsMeUsersGet(
        { search: term, limit, sort_by: 'username' },
        { query: { enabled: term.length > 0, placeholderData: keepPreviousData } },
    )
}

/** The name to show for a user: username, then gamertag, then their ThornyID. */
export function getUserDisplayName(user: Pick<UserOut, 'thorny_id' | 'username' | 'gamertag'>): string {
    return user.username ?? user.gamertag ?? `Player ${user.thorny_id}`
}
