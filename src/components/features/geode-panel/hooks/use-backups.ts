import { queryOptions, useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { serverStatusQueryOptions } from "@/hooks/use-info.ts";
import { backupRestoredToast, backupStartedToast, failureToast } from "@/components/features/geode-panel/geode-toasts.tsx";
import { postToGeode } from "@/components/features/geode-panel/lib/geode-request.ts";
import type { Backup } from "@/components/features/geode-panel/types";

const RESTORE_KEY = ["backups", "restore"];
// Geode answers once the world has been backed up, downloaded and put back
const RESTORE_TIMEOUT = 15 * 60_000;

export const backupsQueryOptions = queryOptions({
    queryKey: ["backups"],
    queryFn: async (): Promise<Backup[]> => {
        const response = await fetch(`/api/geode/backups/`);
        if (!response.ok) throw new Error("Failed to fetch backups");
        return response.json();
    },
});

export function useBackups() {
    const queryClient = useQueryClient();
    const { data, isLoading, isError, refetch } = useQuery(backupsQueryOptions);

    const create = useMutation({
        mutationFn: () => postToGeode("/backups/"),
        networkMode: "always",
        onSuccess: () => {
            // Shows it right away. The next status says when it's done
            queryClient.setQueryData(serverStatusQueryOptions.queryKey, (old) => ({ ...old, status: "backup" }));
            backupStartedToast();
        },
        onError: (error) => failureToast("The backup didn't start", error),
    });

    const restore = useMutation({
        mutationKey: RESTORE_KEY,
        mutationFn: (fullPath: string) =>
            postToGeode("/backups/restore", {
                body: { full_path: fullPath, restore_type: "full" },
                timeout: RESTORE_TIMEOUT,
            }),
        networkMode: "always",
        onSuccess: backupRestoredToast,
        onError: (error) => failureToast("The backup wasn't restored", error),
        onSettled: () => queryClient.invalidateQueries({ queryKey: backupsQueryOptions.queryKey }),
    });

    return {
        backups: data,
        isLoading,
        isError,
        refetch,
        createBackup: () => create.mutate(),
        isStarting: create.isPending,
        restoreBackup: (backup: Backup) => restore.mutate(backup.full_path),
    };
}

/** Whether a backup is being put back, started from anywhere on this page. */
export function useIsRestoring(): boolean {
    return useIsMutating({ mutationKey: RESTORE_KEY }) > 0;
}
