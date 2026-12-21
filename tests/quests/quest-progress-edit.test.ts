import { describe, expect, it } from "vitest";

import {
    advanceProgress,
    completeProgress,
    getPlayerQuestState,
    getProgressSummary,
    objectiveShortLabel,
    resetProgress,
    rollbackProgress,
    setProgressStatus,
} from "@/components/features/quests/lib/quest-progress-edit.ts";
import type { ObjectiveProgressOutStatus, QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

const NOW = "2026-12-01T12:00:00.000Z";

const quest = {
    objectives: [0, 1, 2].map((index) => ({
        objective_id: index + 10,
        order_index: index,
        description: `Objective ${index + 1}`,
        targets: [{ target_uuid: `t${index}`, target_type: "kill", entity: "zombie", count: 5 }],
        customizations: { maximum_deaths: { deaths: 3, fail: true } },
        rewards: [],
    })),
} as unknown as Pick<QuestOut, "objectives">;

function progress(statuses: ObjectiveProgressOutStatus[], status: QuestProgressOut["status"] = "active"): QuestProgressOut {
    return {
        status,
        start_time: statuses.every((objectiveStatus) => objectiveStatus === "pending") ? null : NOW,
        end_time: null,
        objectives: statuses.map((objectiveStatus, index) => ({
            progress_id: 1,
            objective_id: index + 10,
            status: objectiveStatus,
            start_time: objectiveStatus === "pending" ? null : NOW,
            end_time: null,
            target_progress: [{ target_uuid: `t${index}`, target_type: "kill", count: objectiveStatus === "completed" ? 5 : 2 }],
            customization_progress: { maximum_deaths: { deaths: 1 } },
        })),
    } as unknown as QuestProgressOut;
}

const statuses = (value: QuestProgressOut) => value.objectives.map((objective) => objective.status);

describe("advanceProgress", () => {
    it("starts the first objective when nothing is active", () => {
        const next = advanceProgress(quest, progress(["pending", "pending", "pending"]), NOW);
        expect(next.status).toBe("active");
        expect(statuses(next)).toEqual(["active", "pending", "pending"]);
    });

    it("completes the current objective and fills its targets", () => {
        const next = advanceProgress(quest, progress(["completed", "active", "pending"]), NOW);
        expect(statuses(next)).toEqual(["completed", "completed", "active"]);
        expect(next.objectives[1].target_progress[0].count).toBe(5);
    });

    it("completes the quest after the last objective", () => {
        const next = advanceProgress(quest, progress(["completed", "completed", "active"]), NOW);
        expect(next.status).toBe("completed");
        expect(next.end_time).toBe(NOW);
    });
});

describe("rollbackProgress", () => {
    it("reopens the last completed objective and resets the ones after it", () => {
        const next = rollbackProgress(quest, progress(["completed", "completed", "active"]));
        expect(statuses(next)).toEqual(["completed", "active", "pending"]);
        expect(next.objectives[2].target_progress[0].count).toBe(0);
    });
});

describe("completeProgress and resetProgress", () => {
    it("finishes everything", () => {
        expect(statuses(completeProgress(quest, progress(["active", "pending", "pending"]), NOW))).toEqual(["completed", "completed", "completed"]);
    });

    it("resets counts and deaths", () => {
        const next = resetProgress(progress(["completed", "active", "pending"]));
        expect(next.status).toBe("active");
        expect(statuses(next)).toEqual(["pending", "pending", "pending"]);
        expect(getPlayerQuestState(next)).toBe("pending");
        expect(next.objectives.every((objective) => objective.target_progress[0].count === 0)).toBe(true);
        expect(next.objectives[0].customization_progress.maximum_deaths?.deaths).toBe(0);
    });
});

describe("setProgressStatus", () => {
    it("marks the current objective failed when the quest fails", () => {
        const next = setProgressStatus(quest, progress(["completed", "active", "pending"]), "failed", NOW);
        expect(next.status).toBe("failed");
        expect(statuses(next)).toEqual(["completed", "failed", "pending"]);
    });

    it("starts the first objective when a player who hasn't started is set to playing", () => {
        const next = setProgressStatus(quest, progress(["pending", "pending", "pending"]), "active", NOW);
        expect(next.status).toBe("active");
        expect(statuses(next)).toEqual(["active", "pending", "pending"]);
    });

    it("resets a player to not started", () => {
        const next = setProgressStatus(quest, progress(["completed", "active", "pending"]), "pending", NOW);
        expect(next.status).toBe("active");
        expect(getPlayerQuestState(next)).toBe("pending");
    });

    it("brings a dropped player back to playing on the same objective", () => {
        const next = setProgressStatus(quest, progress(["completed", "abandoned", "pending"], "abandoned"), "active", NOW);
        expect(next.status).toBe("active");
        expect(statuses(next)).toEqual(["completed", "active", "pending"]);
    });
});

describe("getPlayerQuestState", () => {
    it("reads an active attempt with nothing started as not started", () => {
        expect(getPlayerQuestState(progress(["pending", "pending", "pending"]))).toBe("pending");
    });

    it("reads an attempt as playing once an objective has started", () => {
        expect(getPlayerQuestState(progress(["active", "pending", "pending"]))).toBe("active");
    });

    it("keeps finished statuses, started or not", () => {
        expect(getPlayerQuestState(progress(["pending", "pending", "pending"], "abandoned"))).toBe("abandoned");
        expect(getPlayerQuestState(progress(["completed", "failed", "pending"], "failed"))).toBe("failed");
    });
});

describe("getProgressSummary", () => {
    it("finds the objective the player is on", () => {
        const summary = getProgressSummary(quest, progress(["completed", "active", "pending"]));
        expect(summary).toMatchObject({ total: 3, completed: 1, currentIndex: 1 });
        expect(summary.currentObjective?.description).toBe("Objective 2");
    });
});

describe("objectiveShortLabel", () => {
    it("builds the label from the first target", () => {
        expect(
            objectiveShortLabel({
                objective_type: "kill",
                description: "Defeat the blazes guarding the fortress",
                targets: [{ target_type: "kill", entity: "minecraft:blaze", count: 20 } as never],
            }),
        ).toBe("Kill 20 blaze");
    });

    it("names the place for a single visit target", () => {
        expect(
            objectiveShortLabel({
                objective_type: "visit",
                description: "",
                targets: [{ target_type: "visit", helper_text: "Coral Point", count: 1 } as never],
            }),
        ).toBe("Reach Coral Point");
    });

    it("counts the places when a visit objective has several", () => {
        const targets = [
            { target_type: "visit", helper_text: "Coral Point", count: 1 } as never,
            { target_type: "visit", helper_text: "Spawn harbour", count: 1 } as never,
        ];
        expect(objectiveShortLabel({ objective_type: "visit", description: "", targets })).toBe("Reach 2 places");
        expect(objectiveShortLabel({ objective_type: "visit", description: "", logic: "sequential", targets })).toBe(
            "Reach 2 places in order",
        );
    });

    it("falls back to the description without targets", () => {
        expect(objectiveShortLabel({ objective_type: "mine", description: "Dig", targets: [] })).toBe("Dig");
    });
});
