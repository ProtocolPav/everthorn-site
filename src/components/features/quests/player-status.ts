import type { PlayerQuestState } from "@/lib/quest-progress-edit.ts";

/** Plain-language names for where a player is on a quest, as admins talk about it. */
export const PLAYER_STATUS_LABELS: Record<PlayerQuestState, string> = {
    pending: "Not started",
    active: "Playing",
    completed: "Finished",
    failed: "Failed",
    abandoned: "Dropped",
};
