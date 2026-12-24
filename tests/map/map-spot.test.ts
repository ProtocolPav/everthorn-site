import { describe, expect, it } from "vitest";

import { DEFAULT_LAYERS } from "@/components/features/map/config/map-defaults";
import { spotCoordinates, spotLink, teleportCommand } from "@/components/features/map/lib/map-spot";

const SPOT = { x: 1340, y: 40, z: -26, layer: "nether", zoom: 1.2345 };

describe("copying a spot", () => {
    it("copies all three numbers, ready for a command", () => {
        expect(spotCoordinates(SPOT)).toBe("1340 40 -26");
        expect(teleportCommand(SPOT)).toBe("/tp @s 1340 40 -26");
    });

    it("keeps the layer and zoom in the link", () => {
        expect(spotLink(SPOT, "https://everthorn.net")).toBe("https://everthorn.net/map?x=1340&z=-26&zoom=1.2&layer=nether");
        expect(spotLink({ ...SPOT, x: 0, zoom: 0 }, "")).toBe("/map?x=0&z=-26&zoom=0&layer=nether");
    });

    it("has a height for every layer", () => {
        for (const layer of DEFAULT_LAYERS) expect(layer.height, layer.id).toBeTypeOf("number");
    });
});
