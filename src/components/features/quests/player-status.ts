import type { QuestProgressOutStatus } from "@/api/nexuscore/model";

/** Plain-language names for a player's quest status, as admins talk about it. */
export const PLAYER_STATUS_LABELS: Record<QuestProgressOutStatus, string> = {
    pending: "Not started",
    active: "Playing",
    completed: "Finished",
    failed: "Failed",
    abandoned: "Dropped",
};
