import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import type { ListUsersV1GuildsMeUsersGetParams } from "@/api/nexuscore/model";
import {
    getListUsersV1GuildsMeUsersGetQueryKey,
    listUsersV1GuildsMeUsersGet,
    useListUsersV1GuildsMeUsersGet,
} from "@/api/nexuscore/users/users.ts";
import { useGetOnlineMembersV1GuildsMeOnlineGet } from "@/api/nexuscore/guilds/guilds.ts";

type PlayerFilters = Omit<ListUsersV1GuildsMeUsersGetParams, "limit" | "cursor">;

/** One page of the directory at a time, following the API's cursor. */
export function usePlayerDirectory(filters: PlayerFilters, pageSize = 25) {
    return useInfiniteQuery({
        queryKey: [...getListUsersV1GuildsMeUsersGetQueryKey(filters), "directory", pageSize],
        queryFn: ({ pageParam, signal }) => listUsersV1GuildsMeUsersGet({ ...filters, limit: pageSize, cursor: pageParam }, { signal }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (page) => page.next_cursor ?? undefined,
        placeholderData: keepPreviousData,
    });
}

/** How many users match, from a one-item page's `total`. */
export function usePlayerCount(filters: PlayerFilters, enabled = true) {
    const { data, isPending } = useListUsersV1GuildsMeUsersGet(
        { ...filters, limit: 1 },
        { query: { enabled, staleTime: 60_000, placeholderData: keepPreviousData } },
    );
    return { count: data?.total, isPending };
}

/** Who is on the server now, refreshed every 15 seconds. */
export function useOnlinePlayers() {
    const { data } = useGetOnlineMembersV1GuildsMeOnlineGet({ query: { refetchInterval: 15_000 } });
    const members = data ?? [];
    return { members, ids: new Set(members.map((member) => member.thorny_id)) };
}

export type { PlayerFilters };
