import { describe, expect, it } from "vitest";

import { Sharpness } from "@/components/features/map/lib/sharpness.ts";

function after(...frames: [count: number, milliseconds: number][]) {
    const sharpness = new Sharpness();
    for (const [count, milliseconds] of frames) for (let i = 0; i < count; i++) sharpness.add(milliseconds);
    return sharpness.share;
}

describe("Sharpness", () => {
    it("stays full on a smooth machine, also with a hiccup now and then", () => {
        expect(after([500, 16.7])).toBe(1);
        expect(after([30, 16.7], [3, 200], [30, 16.7], [3, 200], [100, 16.7])).toBe(1);
    });

    it("goes down step by step while it's slow, and no further than it has to", () => {
        const [once, always] = [after([24, 50], [200, 16.7]), after([500, 50])];
        expect(once).toBeLessThan(1);
        expect(always).toBeLessThan(once);
        expect(always).toBeGreaterThan(0.2);
    });

    it("isn't fooled by a tab in the background", () => {
        expect(after([100, 1000])).toBe(1);
    });
});
