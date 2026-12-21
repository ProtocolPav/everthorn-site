// Only the Geode panel uses this hook, so it belongs in features/geode-panel/hooks/
// (AGENTS.md, "Where code goes"). Move it there with the next Geode work.

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";

export interface Backup {
    full_path: string;
    name: string;
    type: "hourly" | "daily" | "monthly" | string;
    timestamp: string;
    size_bytes: number;
}

const backupsFetcher = async (url: string): Promise<Backup[]> => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch backups");
    return response.json();
};

const restoreFetcher = async (url: string, fullPath: string, restoreType: "full" | "world") => {
    const response = await fetch(url, {
        method: "POST",
        body: JSON.stringify({ full_path: fullPath, restore_type: restoreType }),
        headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to restore backup");
};

const backupsQueryOptions = queryOptions({
    queryKey: ["backups"],
    queryFn: () => backupsFetcher(`/api/geode/backups/`),
});

export function useBackups() {
    const queryClient = useQueryClient();
    const { data, isLoading, error, refetch } = useQuery(backupsQueryOptions);

    async function restoreBackup(fullPath: string, restoreType: "full" | "world" = "full") {
        await restoreFetcher(`/api/geode/backups/restore`, fullPath, restoreType);
        await queryClient.invalidateQueries({ queryKey: backupsQueryOptions.queryKey });
    }

    return { backups: data, isLoading, error, refetch, restoreBackup };
}