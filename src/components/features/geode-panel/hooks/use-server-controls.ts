import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { serverInfoQueryOptions, serverStatusQueryOptions } from "@/hooks/use-info";
import { failureToast } from "@/components/features/geode-panel/geode-toasts.tsx";
import { postToGeode } from "@/components/features/geode-panel/lib/geode-request.ts";
import type { ServerAction } from "@/components/features/geode-panel/lib/server-state.ts";

const ACTIONS: Record<ServerAction, { expected: string; failure: string }> = {
    start:   { expected: "started", failure: "The server wasn't started" },
    stop:    { expected: "stopped", failure: "The server wasn't stopped" },
    restart: { expected: "started", failure: "The server wasn't restarted" },
    kill:    { expected: "stopped", failure: "The server wasn't killed" },
};

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS  = 120_000;
// Geode only answers a restart once the server has stopped
const POST_TIMEOUT_MS  = 120_000;

async function fetchStatus(): Promise<string | undefined> {
    try {
        const response = await fetch(`/api/geode/info/status`);
        return response.ok ? (await response.json()).status : undefined;
    } catch {
        // Keep asking: a network error during a restart is expected
        return undefined;
    }
}

export function useServerControls() {
    const queryClient = useQueryClient();
    const [pendingAction, setPendingAction] = useState<ServerAction | null>(null);
    // A force kill can come in the middle of another action, which then no longer decides what is pending
    const latestRun = useRef(0);

    async function triggerAction(action: ServerAction) {
        const run = ++latestRun.current;
        const isLatest = () => run === latestRun.current;
        const { expected, failure } = ACTIONS[action];
        setPendingAction(action);

        try {
            await postToGeode(`/controls/${action}`, { timeout: POST_TIMEOUT_MS });

            const deadline = Date.now() + POLL_TIMEOUT_MS;
            while (isLatest() && Date.now() < deadline) {
                await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
                const status = await fetchStatus();
                if (status !== expected) continue;
                queryClient.setQueryData(serverStatusQueryOptions.queryKey, (old) => ({ ...old, status }));
                break;
            }
        } catch (error) {
            failureToast(failure, error);
        } finally {
            if (isLatest()) setPendingAction(null);
            queryClient.invalidateQueries({ queryKey: serverInfoQueryOptions.queryKey });
            queryClient.invalidateQueries({ queryKey: serverStatusQueryOptions.queryKey });
        }
    }

    return {
        triggerAction,
        pendingAction,
        isLoading: pendingAction !== null,
    };
}
