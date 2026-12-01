import { cn } from "@/lib/utils";
import type { ObjectiveProgressOutStatus, QuestProgressOutStatus } from "@/api/nexuscore/model";

type Status = QuestProgressOutStatus | ObjectiveProgressOutStatus;

const config: Record<Status, { label: string; dot: string; text: string }> = {
    pending: { label: "Pending", dot: "bg-muted-foreground/40", text: "text-muted-foreground" },
    active: { label: "Active", dot: "bg-sky-500", text: "text-sky-600 dark:text-sky-400" },
    completed: { label: "Completed", dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
    failed: { label: "Failed", dot: "bg-rose-500", text: "text-rose-600 dark:text-rose-400" },
    // Dropped or expired: finished but neutral. A hollow dot keeps it distinct from pending.
    abandoned: { label: "Abandoned", dot: "border-[1.5px] border-neutral-500 dark:border-neutral-400", text: "text-neutral-600 dark:text-neutral-300" },
};

/** Plain-language names for a player's quest status, as admins talk about it. */
export const PLAYER_STATUS_LABELS: Record<QuestProgressOutStatus, string> = {
    pending: "Not started",
    active: "Playing",
    completed: "Finished",
    failed: "Failed",
    abandoned: "Dropped",
};

interface ProgressStatusProps {
    status: Status;
    label?: string;
    className?: string;
}

/** Dot + label status used across the player rows and the progress editor. */
export function ProgressStatus({ status, label, className }: ProgressStatusProps) {
    const value = config[status];

    return (
        <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium", value.text, className)}>
            <span className={cn("size-1.5 shrink-0 rounded-full", value.dot)} aria-hidden="true" />
            {label ?? value.label}
        </span>
    );
}

const pillStyles: Record<QuestProgressOutStatus, string> = {
    pending: "bg-muted text-muted-foreground",
    active: "bg-lapis-soft text-lapis-ink",
    completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    failed: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    abandoned: "bg-muted text-muted-foreground",
};

/** A player's quest status as a soft pill, in the words admins use. */
export function PlayerStatusPill({ status, className }: { status: QuestProgressOutStatus; className?: string }) {
    return (
        <span
            data-slot="player-status-pill"
            className={cn("inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-bold", pillStyles[status], className)}
        >
            {PLAYER_STATUS_LABELS[status]}
        </span>
    );
}
