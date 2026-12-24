import { describe, expect, it } from "vitest";

import { REGION_COLOURS, nextRegionColour } from "@/components/features/map/config/region-colours";
import { REGION_LOOKS } from "@/components/features/map/config/region-looks";

describe("nextRegionColour", () => {
    it("uses every colour once before it starts over", () => {
        const colours = REGION_COLOURS.map((_, i) => nextRegionColour(i));
        expect(new Set(colours).size).toBe(REGION_COLOURS.length);
        expect(nextRegionColour(REGION_COLOURS.length)).toBe(nextRegionColour(0));
    });
});

describe("REGION_LOOKS", () => {
    it("has no two that look the same, so only one is ever picked", () => {
        expect(new Set(REGION_LOOKS.map(({ style }) => JSON.stringify(style))).size).toBe(REGION_LOOKS.length);
    });
});
