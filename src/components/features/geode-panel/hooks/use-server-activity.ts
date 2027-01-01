import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { getGetOnlineMembersV1GuildsMeOnlineGetQueryKey } from "@/api/nexuscore/guilds/guilds.ts";
import { serverInfoQueryOptions, serverStatusQueryOptions, useServerStatus } from "@/hooks/use-info.ts";
import { backupsQueryOptions, useIsRestoring } from "@/components/features/geode-panel/hooks/use-backups.ts";
import { useServerControls } from "@/components/features/geode-panel/hooks/use-server-controls.ts";
import { useUpdates } from "@/components/features/geode-panel/hooks/use-updates.ts";
import { serverState, type ServerAction, type ServerState } from "@/components/features/geode-panel/lib/server-state.ts";

export interface ServerActivity extends ServerState {
    triggerAction: (action: ServerAction) => void;
}

/** Calls `onFinish` when something that was going on stops. */
function useOnFinish(isActive: boolean, onFinish: () => void) {
    const wasActive = useRef(isActive);
    useEffect(() => {
        if (wasActive.current && !isActive) onFinish();
        wasActive.current = isActive;
        // Only the moment it stops matters, not a new function
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isActive]);
}

/**
 * What the server is doing, for the whole panel: every card turns its buttons off while another one has Geode busy. Use
 * it once, on the page, and hand the result to the cards.
 */
export function useServerActivity(): ServerActivity {
    const queryClient = useQueryClient();
    const { status, running, error } = useServerStatus();
    const { triggerAction, pendingAction } = useServerControls();
    const { updates } = useUpdates();
    const isRestoring = useIsRestoring();
    const isUpdating = updates?.in_progress ?? false;

    const state = serverState({
        status,
        running,
        isUnreachable: error !== null,
        isUpdating,
        isRestoring,
        pendingAction,
    });

    useOnFinish(state.isBackingUp, () => queryClient.invalidateQueries({ queryKey: backupsQueryOptions.queryKey }));
    useOnFinish(isUpdating, () => {
        for (const { queryKey } of [serverStatusQueryOptions, serverInfoQueryOptions, backupsQueryOptions]) {
            queryClient.invalidateQueries({ queryKey });
        }
    });

    // Players leave and join again with every stop and start
    useOnFinish(state.isBusy, () =>
        queryClient.invalidateQueries({ queryKey: getGetOnlineMembersV1GuildsMeOnlineGetQueryKey() }),
    );

    return { ...state, triggerAction };
}
