import { describe, expect, it } from "vitest";

import { clearNames, type NameBox } from "@/components/features/map/lib/name-clearance";

const NAME: NameBox = { x: 0, z: 0, halfWidth: 60, halfHeight: 10 };
const group = (x: number, z: number, count: number, home = "town") => ({ members: Array.from({ length: count }, (_, i) => `${x}:${z}:${i}`), at: [x, z], home });
/** A town of this size around the name. */
const townOf = (half: number) => ([x, z]: number[]) => (Math.abs(x) < half && Math.abs(z) < half ? "town" : "land");
const clear = (groups: ReturnType<typeof group>[], more: Partial<Parameters<typeof clearNames<string, string>>[1]> = {}) =>
    clearNames(groups, { names: [NAME], pins: [], resolution: 1, homeAt: townOf(150), ...more });

const isOffName = ([x, z]: number[]) => Math.abs(x) >= 60 + 16 || Math.abs(z) >= 10 + 16;

describe("clearNames", () => {
    it("leaves groups that aren't in the way where they are", () => {
        const groups = [group(0, 60, 3), group(100, 0, 4)];
        expect(clear(groups)).toEqual(groups);
    });

    it("slides a group off the name, to the closest side and inside its region", () => {
        const [{ at, members }] = clear([group(-30, 5, 4)]);
        expect(isOffName(at)).toBe(true);
        expect(at[1]).toBeGreaterThan(0);
        expect(Math.hypot(at[0] + 30, at[1] - 5)).toBeLessThan(40);
        expect(members).toHaveLength(4);
    });

    it("keeps groups apart, and off single pins when it can", () => {
        const pin = [0, 32];
        const cleared = clear([group(0, 2, 5), group(10, 4, 3), group(-40, 0, 3)], { pins: [pin] });
        expect(cleared).toHaveLength(3);
        for (const [i, { at }] of cleared.entries()) {
            expect(isOffName(at)).toBe(true);
            expect(Math.max(Math.abs(at[0] - pin[0]), Math.abs(at[1] - pin[1]))).toBeGreaterThanOrEqual(16);
            for (const other of cleared.slice(i + 1)) {
                expect(Math.max(Math.abs(at[0] - other.at[0]), Math.abs(at[1] - other.at[1]))).toBeGreaterThanOrEqual(32);
            }
        }
    });

    it("joins groups that don't fit with one that does", () => {
        // There's just room above and below the name's middle
        const homeAt = ([x, z]: number[]) => (Math.abs(x) < 20 && Math.abs(z) < 40 ? "town" : "land");
        const cleared = clear([group(0, 0, 5), group(5, 0, 4), group(-5, 0, 3)], { homeAt });
        expect(cleared.length).toBeLessThan(3);
        expect(cleared.flatMap(({ members }) => members)).toHaveLength(12);
        for (const { at } of cleared) expect(isOffName(at)).toBe(true);
    });

    it("goes just outside when the name fills the whole region, as one group", () => {
        const cleared = clear([group(0, 0, 5), group(35, 0, 4)], { homeAt: townOf(20) });
        expect(cleared).toHaveLength(1);
        expect(cleared[0].members).toHaveLength(9);
        expect(isOffName(cleared[0].at)).toBe(true);
    });
});
