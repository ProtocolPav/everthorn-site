import { describe, expect, it } from "vitest";

import type { OnlineMember } from "@/api/nexuscore/model";
import { nearestPlayer } from "@/components/features/map/lib/nearest-player";

const player = (whitelist: string, x: number, z: number, layer = "overworld") =>
    ({ whitelist, dimension: `minecraft:${layer}`, location: [x, 64, z] }) as OnlineMember;

describe("nearestPlayer", () => {
    it("picks the player closest to the middle of the map", () => {
        expect(nearestPlayer([player("Far", 900, 0), player("Near", 10, 20)], [0, 0], "overworld")?.whitelist).toBe("Near");
    });

    it("prefers players on the layer being viewed, and falls back to the others", () => {
        const players = [player("Up", 5, 5), player("Down", 500, 500, "nether")];
        expect(nearestPlayer(players, [0, 0], "nether")?.whitelist).toBe("Down");
        expect(nearestPlayer(players, [0, 0], "the_end")?.whitelist).toBe("Up");
    });

    it("finds nobody when nobody is online", () => {
        expect(nearestPlayer([], [0, 0], "overworld")).toBeUndefined();
    });
});
