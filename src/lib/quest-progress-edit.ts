import { isProgressFinished } from "./quest-lifecycle.ts";
import type {
    ObjectiveOut,
    ObjectiveProgressOut,
    ObjectiveProgressOutStatus,
    QuestOut,
    QuestProgressOut,
    QuestProgressOutStatus,
} from "@/api/nexuscore/model";

/**
 * Pure edits on a player's QuestProgressOut, shared by the progress editor
 * and the bulk actions on the quest page. Each returns a new object.
 */

/**
 * Where a player is on a quest, as admins talk about it: Nexuscore's status, except that an
 * active attempt with no objective started yet is `pending`. The player accepted the quest
 * but hasn't begun it in game; the game starts the first objective once they play.
 */
export type PlayerQuestState = QuestProgressOutStatus | "pending";

/** Whether the player has begun the quest: some objective is no longer pending. */
export function hasStartedQuest(progress: Pick<QuestProgressOut, "objectives">): boolean {
    return progress.objectives.some((objective) => objective.status !== "pending");
}

export function getPlayerQuestState(progress: Pick<QuestProgressOut, "status" | "objectives">): PlayerQuestState {
    return progress.status === "active" && !hasStartedQuest(progress) ? "pending" : progress.status;
}

export function sortedObjectives(quest: Pick<QuestOut, "objectives">): ObjectiveOut[] {
    return [...quest.objectives].sort((a, b) => a.order_index - b.order_index);
}

/** What a target asks for, in the words the editor shows: a mob, a block, a script ID or a place. */
export function targetLabel(target: ObjectiveOut["targets"][number]): string {
    switch (target.target_type) {
        case "kill":
            return target.entity;
        case "mine":
            return target.block;
        case "scriptevent":
            return target.script_id;
        case "visit":
            return target.helper_text;
    }
}

export function completeTargets(
    questObjective: ObjectiveOut | undefined,
    progressObjective: ObjectiveProgressOut,
): ObjectiveProgressOut["target_progress"] {
    if (!questObjective) return progressObjective.target_progress;

    return progressObjective.target_progress.map((targetProgress, index) => {
        const target = questObjective.targets[index];
        if (!target) return targetProgress;

        if (targetProgress.target_type === "visit" && target.target_type === "visit") {
            return { ...targetProgress, count: target.count, seconds: target.seconds ?? targetProgress.seconds ?? 0 };
        }
        if (targetProgress.target_type !== "visit") {
            return { ...targetProgress, count: target.count };
        }
        return targetProgress;
    });
}

export function resetTargets(progressObjective: ObjectiveProgressOut): ObjectiveProgressOut["target_progress"] {
    return progressObjective.target_progress.map((targetProgress) => {
        if (targetProgress.target_type === "visit") {
            return { ...targetProgress, count: 0, seconds: 0 };
        }
        return { ...targetProgress, count: 0 };
    });
}

function objectiveIndex(quest: Pick<QuestOut, "objectives">): (objectiveId: number) => number {
    const ids = sortedObjectives(quest).map((objective) => objective.objective_id);
    return (objectiveId) => ids.indexOf(objectiveId);
}

/** The latest time anything happened on this attempt. */
export function getLastActivity(progress: QuestProgressOut): Date {
    const times = [
        progress.accept_time,
        progress.start_time,
        progress.end_time,
        ...progress.objectives.flatMap((objective) => [objective.start_time, objective.end_time]),
    ]
        .filter((value): value is string => Boolean(value))
        .map((value) => new Date(value).getTime());
    return new Date(Math.max(...times));
}

export interface ProgressSummary {
    total: number;
    completed: number;
    /** Index (in quest order) of the objective the player is on, or null when finished or not started. */
    currentIndex: number | null;
    currentObjective: ObjectiveOut | null;
}

export function getProgressSummary(quest: Pick<QuestOut, "objectives">, progress: QuestProgressOut): ProgressSummary {
    const objectives = sortedObjectives(quest);
    const byId = new Map(progress.objectives.map((objective) => [objective.objective_id, objective]));
    const completed = objectives.filter((objective) => byId.get(objective.objective_id)?.status === "completed").length;
    // The objective the player is on, or stopped on.
    const index = objectives.findIndex((objective) => {
        const status = byId.get(objective.objective_id)?.status;
        return status === "active" || status === "failed" || status === "abandoned";
    });
    return {
        total: objectives.length,
        completed,
        currentIndex: index >= 0 ? index : null,
        currentObjective: index >= 0 ? objectives[index] : null,
    };
}

/** Completes the current objective and starts the next; starts the first one when nothing is active. */
export function advanceProgress(quest: Pick<QuestOut, "objectives">, progress: QuestProgressOut, now: string): QuestProgressOut {
    const objectives = sortedObjectives(quest);
    const indexOf = objectiveIndex(quest);
    const byId = new Map(progress.objectives.map((objective) => [objective.objective_id, objective]));
    const ids = objectives.map((objective) => objective.objective_id);
    const activeIndex = ids.findIndex((id) => {
        const status = byId.get(id)?.status;
        return status === "active" || status === "failed" || status === "abandoned";
    });

    if (activeIndex < 0) {
        const pendingIndex = ids.findIndex((id) => byId.get(id)?.status === "pending");
        if (pendingIndex < 0) return progress;
        const pendingId = ids[pendingIndex];
        return {
            ...progress,
            status: "active",
            start_time: progress.start_time ?? now,
            end_time: null,
            objectives: progress.objectives.map((objective) =>
                objective.objective_id === pendingId ? { ...objective, status: "active" as const, start_time: now } : objective,
            ),
        };
    }

    const nextObjectives = progress.objectives.map((objective) => {
        const order = indexOf(objective.objective_id);
        if (order === activeIndex) {
            return { ...objective, status: "completed" as const, end_time: now, target_progress: completeTargets(objectives[order], objective) };
        }
        if (order === activeIndex + 1) {
            return { ...objective, status: "active" as const, start_time: now, end_time: null };
        }
        return objective;
    });

    const allCompleted = nextObjectives.every((objective) => objective.status === "completed");
    return {
        ...progress,
        objectives: nextObjectives,
        status: allCompleted ? "completed" : "active",
        start_time: progress.start_time ?? now,
        end_time: allCompleted ? now : null,
    };
}

/** Undoes the last completed objective: it becomes current again and everything after it resets. */
export function rollbackProgress(quest: Pick<QuestOut, "objectives">, progress: QuestProgressOut): QuestProgressOut {
    const indexOf = objectiveIndex(quest);
    const ids = sortedObjectives(quest).map((objective) => objective.objective_id);
    const byId = new Map(progress.objectives.map((objective) => [objective.objective_id, objective]));

    let index = -1;
    for (let i = ids.length - 1; i >= 0; i -= 1) {
        if (byId.get(ids[i])?.status === "completed") {
            index = i;
            break;
        }
    }
    if (index < 0) return progress;

    const objectives = progress.objectives.map((objective) => {
        const order = indexOf(objective.objective_id);
        if (order === index) return { ...objective, status: "active" as const, end_time: null };
        if (order > index) {
            return { ...objective, status: "pending" as const, start_time: null, end_time: null, target_progress: resetTargets(objective) };
        }
        return objective;
    });

    return { ...progress, objectives, status: "active", end_time: null };
}

/** Marks every objective, and the quest, as completed. */
export function completeProgress(quest: Pick<QuestOut, "objectives">, progress: QuestProgressOut, now: string): QuestProgressOut {
    const objectives = sortedObjectives(quest);
    const indexOf = objectiveIndex(quest);
    return {
        ...progress,
        status: "completed",
        start_time: progress.start_time ?? now,
        end_time: now,
        objectives: progress.objectives.map((objective) => ({
            ...objective,
            status: "completed" as const,
            start_time: objective.start_time ?? now,
            end_time: objective.end_time ?? now,
            target_progress: completeTargets(objectives[indexOf(objective.objective_id)], objective),
        })),
    };
}

/** Ends the attempt: the current objective takes the same status, unreached ones stay pending. */
export function endProgress(progress: QuestProgressOut, status: "failed" | "abandoned", now: string): QuestProgressOut {
    return {
        ...progress,
        status,
        end_time: now,
        objectives: progress.objectives.map((objective) =>
            objective.status === "active" ? { ...objective, status, end_time: now } : objective,
        ),
    };
}

/** Back to just accepted: nothing started, every count at zero, no deaths. */
export function resetProgress(progress: QuestProgressOut): QuestProgressOut {
    return {
        ...progress,
        status: "active",
        start_time: null,
        end_time: null,
        objectives: progress.objectives.map((objective) => ({
            ...objective,
            status: "pending" as const,
            start_time: null,
            end_time: null,
            target_progress: resetTargets(objective),
            customization_progress: objective.customization_progress.maximum_deaths
                ? { ...objective.customization_progress, maximum_deaths: { deaths: 0 } }
                : objective.customization_progress,
        })),
    };
}

/** Sets where the player is on the quest, moving the objectives along with it so the two never disagree. */
export function setProgressStatus(
    quest: Pick<QuestOut, "objectives">,
    progress: QuestProgressOut,
    status: PlayerQuestState,
    now: string,
): QuestProgressOut {
    const current = getPlayerQuestState(progress);
    if (status === current) return progress;
    if (status === "completed") return completeProgress(quest, progress, now);
    if (status === "pending") return resetProgress(progress);
    if (status === "failed" || status === "abandoned") {
        const started = current === "pending" ? advanceProgress(quest, progress, now) : progress;
        // A finished attempt reopened then ended: the stopped objective is the first unfinished one.
        const reopened = isProgressFinished(started.status) ? reopenProgress(quest, started) : started;
        return endProgress(reopened, status, now);
    }
    // Back to playing.
    if (current === "pending") return advanceProgress(quest, progress, now);
    return reopenProgress(quest, progress);
}

/** Makes a finished attempt active again on the first objective that isn't completed. */
function reopenProgress(quest: Pick<QuestOut, "objectives">, progress: QuestProgressOut): QuestProgressOut {
    if (progress.status === "completed") return rollbackProgress(quest, progress);
    return {
        ...progress,
        status: "active",
        end_time: null,
        objectives: progress.objectives.map((objective) =>
            objective.status === "failed" || objective.status === "abandoned"
                ? { ...objective, status: "active" as const, end_time: null }
                : objective,
        ),
    };
}

export function setObjectiveStatus(
    progress: QuestProgressOut,
    objectiveId: number,
    status: ObjectiveProgressOutStatus,
    now: string,
): QuestProgressOut {
    return {
        ...progress,
        objectives: progress.objectives.map((objective) => {
            if (objective.objective_id !== objectiveId) return objective;
            return {
                ...objective,
                status,
                start_time: status === "pending" ? null : (objective.start_time ?? now),
                end_time: isProgressFinished(status) ? now : null,
            };
        }),
    };
}

export function setTargetCount(progress: QuestProgressOut, objectiveId: number, targetIndex: number, count: number): QuestProgressOut {
    return {
        ...progress,
        objectives: progress.objectives.map((objective) => {
            if (objective.objective_id !== objectiveId) return objective;
            return {
                ...objective,
                target_progress: objective.target_progress.map((targetProgress, index) =>
                    index === targetIndex ? { ...targetProgress, count: Math.max(0, count) } : targetProgress,
                ),
            };
        }),
    };
}

export function setDeaths(progress: QuestProgressOut, objectiveId: number, deaths: number): QuestProgressOut {
    return {
        ...progress,
        objectives: progress.objectives.map((objective) => {
            if (objective.objective_id !== objectiveId) return objective;
            return {
                ...objective,
                customization_progress: { ...objective.customization_progress, maximum_deaths: { deaths: Math.max(0, deaths) } },
            };
        }),
    };
}

const OBJECTIVE_VERBS: Record<string, string> = {
    kill: "Kill",
    mine: "Mine",
    visit: "Reach",
    scriptevent: "Complete",
};

/** "minecraft:sculk_shrieker" reads as "sculk shrieker". */
function readableId(value: string): string {
    return value.replace(/^[a-z_]+:/, "").replace(/_/g, " ").trim();
}

/**
 * A short label for an objective, built from what it asks for rather than
 * its free-text description: "Kill 20 blaze", "Reach Coral Point",
 * "Mine 64 sculk +1 more". Falls back to the description when it has no targets.
 */
export function objectiveShortLabel(objective: Pick<ObjectiveOut, "objective_type" | "targets" | "description">): string {
    const [first, ...rest] = objective.targets;
    if (!first) return objective.description;

    const verb = OBJECTIVE_VERBS[objective.objective_type] ?? "Do";
    const what =
        first.target_type === "visit"
            ? first.helper_text || "the area"
            : readableId(targetLabel(first));
    const count = first.target_type === "visit" || first.count <= 1 ? "" : `${first.count} `;
    const more = rest.length > 0 ? ` +${rest.length} more` : "";
    return `${verb} ${count}${what}${more}`;
}
