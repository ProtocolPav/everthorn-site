import { describe, expect, it } from "vitest";

import { isAimingAt } from "@/components/features/map/lib/aim-cone";

// The bar's layout: 280px wide, the pins button near its right end
const target = { left: 10, right: 290, y: 120 };
const from = { x: 260, y: 30 };

describe("isAimingAt", () => {
    it("counts going down into the panel, also at an angle", () => {
        expect(isAimingAt(from, { x: 260, y: 36 }, target)).toBe(true);
        expect(isAimingAt(from, { x: 246, y: 36 }, target)).toBe(true);
    });

    it("doesn't count going sideways to the other button, even a little downwards", () => {
        expect(isAimingAt(from, { x: 240, y: 30 }, target)).toBe(false);
        expect(isAimingAt(from, { x: 240, y: 33 }, target)).toBe(false);
    });

    it("doesn't count going up, or down past the panel's side", () => {
        expect(isAimingAt(from, { x: 260, y: 20 }, target)).toBe(false);
        expect(isAimingAt(from, { x: 280, y: 36 }, target)).toBe(false);
    });
});
