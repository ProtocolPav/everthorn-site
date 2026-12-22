import { describe, expect, it } from "vitest";

import type { ObjectiveOut, ObjectiveProgressOut, QuestOut, QuestProgressOut } from "@/api/nexuscore/model";
import { questPlaces, readQuest } from "@/components/features/map/lib/quest-spots";

const visit = (uuid: string, x: number, radius = 7) => ({
    target_uuid: uuid, target_type: "visit" as const, count: 1, helper_text: `Place ${uuid}`,
    coordinates: [x, 64, 0] as [number, number, number], horizontal_radius: radius,
});
const step = (id: number, options: Partial<ObjectiveOut> = {}): ObjectiveOut => ({
    objective_id: id, order_index: id, description: `Step ${id}`, objective_type: "visit", logic: "and",
    targets: [visit("a", 0)], customizations: {}, rewards: [], ...options,
});
const reached = (id: number, status: ObjectiveProgressOut["status"], counts: Record<string, number> = {}): ObjectiveProgressOut => ({
    progress_id: id, objective_id: id, start_time: null, end_time: null, status, customization_progress: {},
    target_progress: Object.entries(counts).map(([target_uuid, count]) => ({ target_uuid, target_type: "visit" as const, count })),
});
const read = (objectives: ObjectiveOut[], progress: ObjectiveProgressOut[]) =>
    readQuest(
        { quest_id: 1, title: "Quest", quest_type: "side", end_time: "2030-01-01T00:00:00Z", objectives } as unknown as QuestOut,
        { quest_id: 1, objectives: progress } as unknown as QuestProgressOut,
    );

describe("readQuest", () => {
    it("shows only the step someone is on", () => {
        const quest = read([step(2), step(1), step(3)], [reached(1, "completed"), reached(2, "active"), reached(3, "pending")]);
        expect(quest?.task).toBe("Step 2");
        expect(read([step(1)], [reached(1, "completed")])).toBeNull();
    });

    it("never shows where a place to visit is, only its clue", () => {
        const targets = [{ ...visit("a", 4321), helper_text: "the place where the sun meets the sky" }];
        const quest = read([step(1, { targets })], [reached(1, "active")])!;
        expect(quest).toMatchObject({ spots: [], clues: ["The place where the sun meets the sky"] });
        expect(JSON.stringify(quest)).not.toContain("4321");
        expect(read([step(1, { targets: [{ ...visit("a", 0), helper_text: "" }] })], [reached(1, "active")])?.clues).toEqual(["Step 1"]);
    });

    it("shows locations and waypoints exactly, whatever their size and whatever else is there", () => {
        const at = [2, 64, 1] as [number, number, number];
        const customizations = {
            location: { coordinates: at, horizontal_radius: 12, vertical_radius: 384 },
            waypoint: { waypoints: [{ coordinates: at, waypoint_type: "question" as const, dimension: "minecraft:nether" }] },
        };
        expect(read([step(1, { customizations })], [reached(1, "active")])).toMatchObject({
            spots: [
                { kind: "location", x: 2, z: 1, coordinates: at, radius: 12 },
                { kind: "waypoint", x: 2, z: 1, coordinates: at, radius: null, layer: "nether" },
            ],
            clues: ["Place a"],
        });
    });

    it("leaves out places already visited, and later ones when they go in order", () => {
        const targets = [visit("a", 0), visit("b", 500), visit("c", 900)];
        const clues = (logic: ObjectiveOut["logic"]) => read([step(1, { targets, logic })], [reached(1, "active", { a: 1 })])!.clues;
        expect(clues("and")).toEqual(["Place b", "Place c"]);
        expect(clues("sequential")).toEqual(["Place b"]);
    });

    it("counts the progress of all targets, or of the best one when any will do", () => {
        const targets = [{ ...visit("a", 0), count: 10 }, { ...visit("b", 0), count: 6 }];
        const progress = [reached(1, "active", { a: 4, b: 3 })];
        expect(read([step(1, { targets })], progress)).toMatchObject({ done: 7, needed: 16 });
        expect(read([step(1, { targets, logic: "or", target_count: 12 })], progress)).toMatchObject({ done: 7, needed: 12 });
    });
});

describe("questPlaces", () => {
    it("names a spot by its quest when it's all there is, and apart when there's more", () => {
        const at = [2, 64, 1] as [number, number, number];
        const waypoints = [1, 2].map(() => ({ coordinates: at, waypoint_type: "star" as const }));
        const names = (options: Partial<ObjectiveOut>) => questPlaces(read([step(1, options)], [reached(1, "active")])!).map(({ name }) => name);
        expect(names({ targets: [], customizations: { waypoint: { waypoints: waypoints.slice(1) } } })).toEqual(["Quest"]);
        expect(names({ customizations: { waypoint: { waypoints: waypoints.slice(1) } } })).toEqual(["Waypoint"]);
        expect(names({ customizations: { waypoint: { waypoints } } })).toEqual(["Waypoint 1", "Waypoint 2"]);
    });
});
