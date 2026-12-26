import { describe, expect, it } from "vitest";

import { groupSize, nextPlace, planMove, toggleAround } from "@/components/editor/block-moves.ts";

const p = (indent = 0) => ({ type: "p", indent });
const toggle = (indent = 0) => ({ type: "toggle", indent });

// 0 text, 1 toggle, 2-3 in it, 4 toggle in it, 5 in that one, 6 text, 7 list item
const PAGE = [p(), toggle(), p(1), p(1), toggle(1), p(2), p(), p(1)];

describe("toggleAround", () => {
    it("finds the toggle a block is in", () => {
        expect(PAGE.map((_, i) => toggleAround(PAGE, i))).toEqual([-1, -1, 1, 1, 1, 4, -1, -1]);
    });
});

describe("groupSize", () => {
    it("takes along what is in a toggle", () => {
        expect(PAGE.map((_, i) => groupSize(PAGE, i))).toEqual([1, 5, 1, 1, 2, 1, 1, 1]);
    });
});

describe("planMove", () => {
    it("moves a block up and down", () => {
        expect(planMove(PAGE, 6, 0)).toEqual({ from: 6, size: 1, to: 0, indent: 0 });
        expect(planMove(PAGE, 0, 7)).toEqual({ from: 0, size: 1, to: 6, indent: 0 });
    });

    it("moves a toggle with everything in it", () => {
        expect(planMove(PAGE, 1, 7)).toEqual({ from: 1, size: 5, to: 2, indent: 0 });
        expect(planMove(PAGE, 1, 0)).toEqual({ from: 1, size: 5, to: 0, indent: 0 });
    });

    it("indents what goes into a toggle, and not what comes out", () => {
        expect(planMove(PAGE, 0, 3)?.indent).toBe(1);
        expect(planMove(PAGE, 0, 5)?.indent).toBe(2);
        expect(planMove(PAGE, 5, 0)?.indent).toBe(-2);
    });

    it("keeps a list item's own indent", () => {
        expect(planMove(PAGE, 7, 0)?.indent).toBe(0);
        expect(planMove(PAGE, 7, 3)?.indent).toBe(1);
    });

    it("does nothing when a block stays where it is, or would go into itself", () => {
        expect(planMove(PAGE, 0, 0)).toBeNull();
        expect(planMove(PAGE, 0, 1)).toBeNull();
        expect(planMove(PAGE, 1, 4)).toBeNull();
    });
});

describe("nextPlace", () => {
    it("goes past a whole toggle", () => {
        expect(nextPlace(PAGE, 0, "down")).toBe(6);
        expect(nextPlace(PAGE, 6, "up")).toBe(1);
    });

    it("goes one by one in a toggle, and then out of it", () => {
        expect(nextPlace(PAGE, 3, "up")).toBe(2);
        expect(nextPlace(PAGE, 2, "up")).toBe(1);
    });

    it("stops at the ends of the page", () => {
        expect(nextPlace(PAGE, 0, "up")).toBeNull();
        expect(nextPlace(PAGE, 7, "down")).toBeNull();
    });

    it("takes text past other text together with the picture beside it", () => {
        const picture = { type: "img", float: "left" };
        const page = [p(), picture, p(), p()];
        expect(nextPlace(page, 3, "up")).toBe(1);
        expect(nextPlace(page, 2, "up")).toBe(0);
        expect(nextPlace(page, 0, "down")).toBe(3);
        expect(nextPlace([p(), picture], 0, "down")).toBeNull();
    });

    it("takes a picture past one text at a time", () => {
        const page = [p(), { type: "img", float: "left" }, p(), p()];
        expect(nextPlace(page, 1, "up")).toBe(0);
        expect(nextPlace(page, 1, "down")).toBe(3);
    });
});
