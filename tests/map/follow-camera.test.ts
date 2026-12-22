import { describe, expect, it } from "vitest";

import { followStep } from "@/components/features/map/lib/follow-camera";

const step = { center: [0, 0], target: [100, 0], resolution: 1, size: [800, 600], elapsedMs: 16, reducedMotion: false };

describe("followStep", () => {
    it("glides closer without overshooting, and then holds still", () => {
        let center = [0, 0];
        for (let frame = 0; frame < 200; frame++) {
            const next = followStep({ ...step, center });
            if (!next) break;
            expect(next[0]).toBeGreaterThan(center[0]);
            expect(next[0]).toBeLessThanOrEqual(100);
            center = next;
        }
        expect(followStep({ ...step, center })).toBeNull();
        expect(center[0]).toBeCloseTo(100, 0);
    });

    it("jumps over long distances, and with reduced motion", () => {
        expect(followStep({ ...step, target: [5000, 0] })).toEqual([5000, 0]);
        expect(followStep({ ...step, reducedMotion: true })).toEqual([100, 0]);
    });

    it("measures distance on the screen, not in blocks", () => {
        expect(followStep({ ...step, target: [5000, 0], resolution: 32 })?.[0]).toBeLessThan(5000);
    });
});
