import { describe, expect, it } from "vitest";

import { createObjective } from "@/components/features/quests/editor/lib/create-objective.ts";
import { amend, change, redo, startHistory, undo } from "@/components/features/quests/editor/lib/draft-history.ts";
import {
    addSpot,
    canRemoveSpot,
    describeSpot,
    kindsToAdd,
    placeSpot,
    readSpots,
    removeSpot,
    type QuestDraft,
} from "@/components/features/quests/editor/lib/quest-spots.ts";
import { objectiveSchema } from "@/components/features/quests/schemas/quest-form.tsx";

const place = { x: 100, y: 70, z: -40, radius: 12, dimension: "minecraft:overworld" };
const nether = { ...place, dimension: "minecraft:nether" };

function quest(): QuestDraft {
    const kill = createObjective([]);
    return { objectives: [kill, createObjective([kill], "visit")], dimensions: {} };
}

describe("a quest's spots", () => {
    it("lists a blank target as not placed", () => {
        expect(readSpots(quest())).toMatchObject([{ id: "objectives[1].targets[0]", kind: "visit", at: null, radius: 7 }]);
    });

    it("places it, and leaves the other objective alone", () => {
        const before = quest();
        const after = placeSpot(before, readSpots(before)[0], place);
        expect(after.objectives[0]).toBe(before.objectives[0]);
        expect(after.objectives[1].targets[0]).toMatchObject({ coordinates: [100, 70, -40], horizontal_radius: 12, vertical_radius: undefined });
        expect(readSpots(before)[0].at).toBeNull();
    });

    it("keeps an area on the dimension it was placed in while the map is open", () => {
        const before = quest();
        expect(readSpots(placeSpot(before, readSpots(before)[0], nether))[0].dimension).toBe("minecraft:nether");
    });

    it("adds a waypoint and an area to any objective, which the form accepts", () => {
        const first = addSpot(quest(), 0, "waypoint", nether);
        const second = addSpot(first.draft, 0, "waypoint", place);
        const { draft, id } = addSpot(second.draft, 0, "location", place);
        expect([first.id, second.id, id]).toEqual([
            "objectives[0].customizations.waypoint.waypoints[0]",
            "objectives[0].customizations.waypoint.waypoints[1]",
            "objectives[0].customizations.location",
        ]);
        expect(readSpots(draft).map(({ name, dimension }) => [name, dimension])).toEqual([
            ["Require Location", "minecraft:overworld"],
            ["Waypoint 1", "minecraft:nether"],
            ["Waypoint 2", "minecraft:overworld"],
            ["Locate", "minecraft:overworld"],
        ]);
        const { success } = objectiveSchema.shape.customizations.safeParse(draft.objectives[0].customizations);
        expect(success).toBe(true);
        expect(kindsToAdd(draft.objectives[0])).toEqual(["waypoint"]);
        expect(kindsToAdd(draft.objectives[1])).toEqual(["visit", "location", "waypoint"]);
    });

    it("adds a whole objective, which only needs its texts", () => {
        const { draft, id } = addSpot(quest(), null, "visit", place);
        const named = describeSpot(draft, readSpots(draft).find((spot) => spot.id === id)!, "the old windmill");
        expect(id).toBe("objectives[2].targets[0]");
        expect(named.objectives[2]).toMatchObject({ objective_id: 2, order_index: 2, objective_type: "visit" });
        expect(objectiveSchema.safeParse({ ...named.objectives[2], description: "Find it" }).success).toBe(true);
    });

    it("removes spots, but not the only thing to do", () => {
        const { draft } = addSpot(quest(), 1, "visit", place);
        const [first] = readSpots(draft);
        expect(canRemoveSpot(draft, first)).toBe(true);
        const left = removeSpot(draft, first);
        expect(readSpots(left)).toMatchObject([{ id: "objectives[1].targets[0]", at: { x: 100, z: -40 } }]);
        expect(canRemoveSpot(left, readSpots(left)[0])).toBe(false);

        const waypoint = addSpot(quest(), 0, "waypoint", place).draft;
        expect(removeSpot(waypoint, readSpots(waypoint)[0]).objectives[0].customizations.waypoint).toBeNull();
    });

    it("never uses an objective id twice", () => {
        const [first, second] = quest().objectives;
        expect(createObjective([second]).objective_id).toBe(2);
        expect(createObjective([first, second]).objective_id).toBe(2);
    });
});

describe("the map's history", () => {
    it("undoes and redoes, and takes typing as one change", () => {
        let history = change(startHistory("a"), "b");
        history = change(change(change(history, "1", "x"), "12", "x"), "123", "x");
        expect(undo(history).now).toBe("b");
        expect(undo(undo(history)).now).toBe("a");
        expect(redo(undo(history)).now).toBe("123");
        expect(change(undo(history), "c").future).toEqual([]);
        expect(undo(startHistory("a")).now).toBe("a");
    });

    it("takes placing an area and giving it its size as one change", () => {
        const sized = amend(change(startHistory("a"), "placed"), "sized");
        expect(sized.now).toBe("sized");
        expect(undo(sized).now).toBe("a");
    });
});
