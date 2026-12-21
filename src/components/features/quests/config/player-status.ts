import type { Tone } from "@/components/admin/tone.ts";
import type { PlayerQuestState } from "@/components/features/quests/lib/quest-progress-edit.ts";

/** Plain-language names for where a player is on a quest, as admins talk about it. */
export const PLAYER_STATUS_LABELS: Record<PlayerQuestState, string> = {
    pending: "Not started",
    active: "Playing",
    completed: "Finished",
    failed: "Failed",
    abandoned: "Dropped",
};

/** The tag colour for each status: sky playing, green finished, red failed, grey otherwise. */
export const PLAYER_STATUS_TONE: Record<PlayerQuestState, Tone> = {
    active: "sky",
    pending: "grey",
    completed: "green",
    failed: "red",
    abandoned: "grey",
};
