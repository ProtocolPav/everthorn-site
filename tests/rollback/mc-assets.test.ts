import { describe, expect, it } from "vitest";

import { BANNER_BASE, DYE_COLORS, bannerPattern, dyeHex, mcIcon, mcMobFace, mcSound } from "@/components/features/rollback/lib/mc-assets.ts";

describe("mc-assets", () => {
    it("knows all 16 dye colours", () => {
        expect(Object.keys(DYE_COLORS)).toHaveLength(16);
        expect(dyeHex("blue")).toBe("#3C44AA");
        expect(dyeHex("not-a-dye")).toBe(DYE_COLORS.white);
    });

    it("finds banner patterns and the base", () => {
        expect(BANNER_BASE).toBe("/mc/banner/base.png");
        expect(bannerPattern("gradient_up")).toBe("/mc/banner/gradient_up.png");
        expect(bannerPattern("illager")).toBeNull();
    });

    it("finds mob faces with or without a namespace", () => {
        expect(mcMobFace("minecraft:zombie")).toBe("/mc/mobs/zombie.png");
        expect(mcMobFace("creeper")).toBe("/mc/mobs/creeper.png");
    });

    it("falls back to synced Bedrock icons", () => {
        expect(mcIcon("minecraft:brick_block")).toMatch(/^\/mc\//);
        expect(mcIcon(null)).toBeNull();
    });

    it("finds sounds by key", () => {
        expect(mcSound("note.harp")).toMatch(/^\/mc\/sounds\/note\.harp\.(m4a|wav)$/);
        expect(mcSound("nope")).toBeNull();
    });
});
