import { describe, expect, it } from "vitest";

import type { InteractionOut } from "@/api/nexuscore/model";
import { groupInteractions } from "@/components/features/players/lib/activity.ts";

let id = 0;
const at = (secondsAgo: number, type: InteractionOut["type"], reference: string): InteractionOut => ({
    interaction_id: ++id,
    thorny_id: 1,
    type,
    reference,
    coordinates: [0, 0, 0],
    mainhand: null,
    time: new Date(Date.UTC(2026, 11, 20, 12, 0, 0) - secondsAgo * 1000).toISOString(),
    dimension: "minecraft:overworld",
});

describe("groupInteractions", () => {
    it("folds close repeats and keeps order", () => {
        const groups = groupInteractions([
            at(0, "mine", "minecraft:stone"),
            at(10, "mine", "minecraft:stone"),
            at(20, "mine", "minecraft:stone"),
            at(30, "place", "minecraft:torch"),
            at(40, "mine", "minecraft:stone"),
        ]);
        expect(groups.map((group) => [group.latest.reference, group.count])).toEqual([
            ["minecraft:stone", 3],
            ["minecraft:torch", 1],
            ["minecraft:stone", 1],
        ]);
    });

    it("splits runs with more than a minute between them, and never groups deaths", () => {
        expect(groupInteractions([at(0, "mine", "minecraft:stone"), at(90, "mine", "minecraft:stone")])).toHaveLength(2);
        expect(groupInteractions([at(0, "die", "minecraft:zombie"), at(5, "die", "minecraft:zombie")])).toHaveLength(2);
    });
});
