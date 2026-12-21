import type { QuestOut } from "@/api/nexuscore/model";

export type QuestLifecycle = "active" | "scheduled" | "expired";

export function getQuestLifecycle(quest: Pick<QuestOut, "start_time" | "end_time">, now: Date = new Date()): QuestLifecycle {
    const start = new Date(quest.start_time).getTime();
    const end = new Date(quest.end_time).getTime();
    const t = now.getTime();
    if (t < start) return "scheduled";
    if (t > end) return "expired";
    return "active";
}

export function getQuestBoundary(quest: Pick<QuestOut, "start_time" | "end_time">, lifecycle?: QuestLifecycle): Date {
    const status = lifecycle ?? getQuestLifecycle(quest);
    return new Date(status === "scheduled" ? quest.start_time : quest.end_time);
}

/** Short human countdown: "in 3d", "in 5h" (scheduled), "2d left", "5h left" (active), "Ended". */
export function formatCountdown(quest: Pick<QuestOut, "start_time" | "end_time">, now: Date = new Date()): string {
    const lifecycle = getQuestLifecycle(quest, now);
    const boundary = getQuestBoundary(quest, lifecycle);
    const diffMs = boundary.getTime() - now.getTime();
    if (lifecycle === "expired" || diffMs <= 0) return "Ended";

    const mins = Math.max(1, Math.floor(diffMs / 60000));
    const hours = Math.floor(mins / 60);
    const amount = mins < 60 ? `${mins}m` : hours < 48 ? `${hours}h` : `${Math.ceil(hours / 24)}d`;
    return lifecycle === "scheduled" ? `in ${amount}` : `${amount} left`;
}

/** Progress statuses that end a player's attempt. `abandoned` = dropped by the player or expired. */
export const FINISHED_PROGRESS_STATUSES = ["completed", "failed", "abandoned"] as const;

export type FinishedProgressStatus = (typeof FINISHED_PROGRESS_STATUSES)[number];

export function isProgressFinished(status: string): status is FinishedProgressStatus {
    return (FINISHED_PROGRESS_STATUSES as readonly string[]).includes(status);
}
