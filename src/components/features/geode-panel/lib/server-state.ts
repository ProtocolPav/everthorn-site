import type { Tone } from "@/components/admin/tone.ts";

export type ServerAction = "start" | "stop" | "restart" | "kill";

export interface ServerSituation {
    /** What Geode says, or undefined while it loads. */
    status: string | undefined;
    /** What a newer Geode says it's working on. */
    running?: string[];
    isUnreachable: boolean;
    isUpdating: boolean;
    isRestoring: boolean;
    pendingAction: ServerAction | null;
}

export interface ServerState {
    label: string;
    tone: Tone;
    /** Something is going on, so nothing else can start. Only a force kill still can. */
    isBusy: boolean;
    isOnline: boolean;
    isOffline: boolean;
    isBackingUp: boolean;
    /** Whether the button to start it takes the place of Restart and Stop. */
    showsStart: boolean;
}

const ACTION_LABELS: Record<ServerAction, string> = {
    start: "Starting",
    stop: "Stopping",
    restart: "Restarting",
    kill: "Stopping",
};

const BUSY_LABELS: Record<string, string> = {
    starting: "Starting",
    stopping: "Stopping",
    backup: "Backing up",
    map_update: "Updating the map",
};

function busyLabel({ status, running, isUpdating, isRestoring, pendingAction }: ServerSituation): string | null {
    // The biggest job first: an update and a restore back up and stop the server on their way
    if (isUpdating) return "Updating";
    if (isRestoring) return "Restoring";
    if (pendingAction) return ACTION_LABELS[pendingAction];
    if (running?.includes("backup")) return BUSY_LABELS.backup;
    if (!status || status === "started" || status === "stopped") return null;
    return BUSY_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ");
}

/** One answer to what the server is doing, from Geode's status and what was just asked of it. */
export function serverState(situation: ServerSituation): ServerState {
    const { status, running, isUnreachable, pendingAction } = situation;
    const busy = busyLabel(situation);
    const isOnline = !busy && !isUnreachable && status === "started";
    const isOffline = !busy && !isUnreachable && status === "stopped";

    const [label, tone]: [string, Tone] = busy
        ? [busy, "sky"]
        : isUnreachable
          ? ["Not reachable", "amber"]
          : isOnline
            ? ["Online", "green"]
            : isOffline
              ? ["Offline", "grey"]
              : ["Loading", "grey"];

    return {
        label,
        tone,
        isBusy: busy !== null,
        isOnline,
        isOffline,
        isBackingUp: status === "backup" || (running?.includes("backup") ?? false),
        showsStart: isOffline || pendingAction === "start",
    };
}
