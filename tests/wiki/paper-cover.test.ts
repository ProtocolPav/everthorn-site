import { describe, expect, it } from "vitest";

import { paperParams, renderPaper } from "@/components/features/wiki/lib/paper-cover.ts";

describe("paperParams", () => {
    it("gives a page the same cover every time", () => {
        expect(paperParams("spawn_village", "projects")).toEqual(paperParams("spawn_village", "projects"));
    });

    it("gives different pages different covers", () => {
        expect(paperParams("spawn_village", "projects")).not.toEqual(paperParams("padova", "projects"));
    });

    it("keeps the shape within the shader's ranges", () => {
        for (const slug of ["a", "spawn_village", "the-great-library", "padova", "x".repeat(40)]) {
            const params = paperParams(slug, "lore");
            expect(params.colors).toHaveLength(4);
            expect(params.scale).toBeGreaterThanOrEqual(0.85);
            expect(params.scale).toBeLessThanOrEqual(1.2);
            expect(params.positions).toBeGreaterThanOrEqual(30);
            expect(params.positions).toBeLessThanOrEqual(58);
        }
    });
});

describe("renderPaper", () => {
    const params = paperParams("spawn_village", "projects");

    it("fills every pixel, opaque", () => {
        const pixels = renderPaper(params, 32, 24);
        expect(pixels).toHaveLength(32 * 24 * 4);
        for (let i = 3; i < pixels.length; i += 4) expect(pixels[i]).toBe(255);
    });

    it("draws the same pixels for the same page", () => {
        expect(renderPaper(params, 32, 24)).toEqual(renderPaper(params, 32, 24));
    });

    it("has grain: neighbouring pixels differ", () => {
        const pixels = renderPaper(params, 64, 48);
        let differing = 0;
        for (let i = 0; i < pixels.length - 4; i += 4) if (pixels[i] !== pixels[i + 4]) differing++;
        expect(differing / (64 * 48)).toBeGreaterThan(0.5);
    });
});
