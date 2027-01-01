import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminToast } from "@/components/admin/toast.tsx";
import { failureToast } from "@/components/features/geode-panel/geode-toasts.tsx";
import { GeodeError, postToGeode } from "@/components/features/geode-panel/lib/geode-request.ts";
import type { UpdateStatus } from "@/components/features/geode-panel/types";

const updatesQueryOptions = queryOptions({
    queryKey: ["server", "updates"],
    queryFn: async (): Promise<UpdateStatus> => {
        const response = await fetch(`/api/geode/updates/`, { signal: AbortSignal.timeout(60_000) });
        if (!response.ok) throw new Error("Failed to check for updates");
        return response.json();
    },
    // Every check makes Geode look up the newest versions, so it isn't repeated each time the page gets focus
    staleTime: 60_000,
    retry: 1,
    refetchInterval: (query) => (query.state.data?.in_progress ? 3000 : 5 * 60_000),
});

/** What is installed, what can be updated and how the last update went. */
export function useUpdates() {
    const queryClient = useQueryClient();
    const { data, isFetching, isError, dataUpdatedAt, refetch } = useQuery(updatesQueryOptions);

    /** Follows the update from here on, without calling this a new check. */
    function follow() {
        queryClient.setQueryData(
            updatesQueryOptions.queryKey,
            (old) => old && { ...old, in_progress: true },
            { updatedAt: dataUpdatedAt },
        );
    }

    const install = useMutation({
        mutationFn: () => postToGeode("/updates/apply"),
        networkMode: "always",
        onSuccess: follow,
        onError: (error) => {
            // Someone else was first, or Geode itself: follow that one
            if (error instanceof GeodeError && error.status === 409) {
                follow();
                adminToast({ title: "An update is already running" });
                return;
            }
            failureToast("The update didn't start", error);
            refetch();
        },
    });

    return {
        updates: data,
        isChecking: isFetching,
        isError,
        checkedAt: dataUpdatedAt,
        check: refetch,
        install: () => install.mutate(),
        isStarting: install.isPending,
    };
}
