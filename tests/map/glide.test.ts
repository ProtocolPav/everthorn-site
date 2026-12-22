import { describe, expect, it } from "vitest";

import { glideTo, isVisibleStep } from "@/components/features/map/lib/glide";

describe("gliding players", () => {
    it("never stand still while someone keeps walking, also when a position comes in late", () => {
        let from = [0, 0];
        let last = 0;
        for (let second = 1; second <= 8; second++) {
            const wait = second % 3 === 0 ? 1150 : 1000;
            for (let ms = 50; ms <= wait; ms += 50) {
                const { at } = glideTo(from, [second * 5, 0], ms);
                expect(at[0]).toBeGreaterThan(last);
                expect(at[0]).toBeLessThanOrEqual(second * 5);
                last = at[0];
            }
            from = [last, 0];
        }
    });

    it("arrive exactly where they are", () => {
        expect(glideTo([0, 0], [3, 4], 5000)).toEqual({ at: [3, 4], arrived: true });
    });

    it("only move when it can be seen", () => {
        expect(isVisibleStep([0, 0], [0.5, 0], 1)).toBe(true);
        expect(isVisibleStep([0, 0], [0.5, 0], 16)).toBe(false);
    });
});
