import { queryOptions, useQuery } from "@tanstack/react-query";

export interface ServerInfo {
    minecraft_version: string;
    geode_version: string;
    server_start: string;
    geode_start: string;
    status: "stopped" | "started" | "backup" | "map_update" | string;
    /** What Geode is working on, e.g. "backup". Only a newer Geode says so. */
    running?: string[];
    tasks: { name: string; coro: string }[];
}

const infoFetcher = async (url: string): Promise<ServerInfo> => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch server info");
    return response.json();
};

const statusFetcher = async (url: string): Promise<Pick<ServerInfo, "status" | "running">> => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch server status");
    return response.json();
};

export const serverInfoQueryOptions = queryOptions({
    queryKey: ["server", "info"],
    queryFn: () => infoFetcher(`/api/geode/info/`),
    refetchInterval: 5000,
});

export const serverStatusQueryOptions = queryOptions({
    queryKey: ["server", "status"],
    queryFn: () => statusFetcher(`/api/geode/info/status`),
    refetchInterval: 5000,
});

export function useServerInfo() {
    const { data, isLoading, error, refetch } = useQuery(serverInfoQueryOptions);
    return { info: data, isLoading, error, refetch };
}

export function useServerStatus() {
    const { data, isLoading, error, refetch } = useQuery(serverStatusQueryOptions);
    return { status: data?.status, running: data?.running, isLoading, error, refetch };
}