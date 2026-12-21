import type { Tone } from "@/components/admin/tone.ts";
import type { QuestProgressOutStatus } from "@/api/nexuscore/model";

/** Plain-language names for a player's quest status, as admins talk about it. */
export const PLAYER_STATUS_LABELS: Record<QuestProgressOutStatus, string> = {
    pending: "Not started",
    active: "Playing",
    completed: "Finished",
    failed: "Failed",
    abandoned: "Dropped",
};

/** The tag colour for each status: sky playing, green finished, red failed, grey otherwise. */
export const PLAYER_STATUS_TONE: Record<QuestProgressOutStatus, Tone> = {
    active: "sky",
    pending: "grey",
    completed: "green",
    failed: "red",
    abandoned: "grey",
};
