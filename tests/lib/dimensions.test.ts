import { describe, expect, it } from "vitest";

import { dimensionLabel, dimensionLayer, isDimension, layerDimension } from "@/lib/dimensions.ts";

describe("dimensions", () => {
    it("names dimensions, and unknown ones without their namespace", () => {
        expect(dimensionLabel("minecraft:nether")).toBe("Nether");
        expect(dimensionLabel("minecraft:the_end")).toBe("The End");
        expect(dimensionLabel("minecraft:deep_dark")).toBe("deep_dark");
    });

    it("knows only the Bedrock ids", () => {
        expect(isDimension("minecraft:nether")).toBe(true);
        expect(isDimension("minecraft:the_nether")).toBe(false);
        expect(isDimension(null)).toBe(false);
    });

    it("maps dimensions to map layers and back", () => {
        expect(dimensionLayer("minecraft:nether")).toBe("nether");
        expect(dimensionLayer(undefined)).toBe("overworld");
        expect(layerDimension("the_end")).toBe("minecraft:the_end");
        expect(layerDimension("subway")).toBe("minecraft:overworld");
        expect(layerDimension("unknown")).toBeUndefined();
    });
});
