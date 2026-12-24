import { describe, expect, it } from "vitest";

import { mapLink } from "@/lib/map-link.ts";

describe("mapLink", () => {
    it("opens the right layer on whole blocks", () => {
        expect(mapLink([1204.4, 64, -332.6], "minecraft:nether")).toBe("/map?x=1204&z=-333&zoom=3&layer=nether");
    });

    it("falls back to the overworld", () => {
        expect(mapLink([1, 2, 3], null, { zoom: 4 })).toBe("/map?x=1&z=3&zoom=4&layer=overworld");
    });

    it("can open the editor, ready to move things", () => {
        expect(mapLink([1, 2, 3], "minecraft:the_end", { editor: "move" })).toBe("/admin/map?x=1&z=3&zoom=3&layer=the_end&mode=move");
    });
});
