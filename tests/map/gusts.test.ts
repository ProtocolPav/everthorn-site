import { describe, expect, it } from "vitest";

import { Gusts, MOST_GUSTS } from "@/components/features/map/lib/gusts";

const FRAME = 1 / 30;
const groundAt = (x: number, y: number) => [x, y];

function pass(gusts: Gusts, seconds: number) {
    for (let time = 0; time < seconds; time += FRAME) gusts.advance(FRAME, 1, groundAt);
}

const strongest = (gusts: Gusts) => Math.max(0, ...gusts.list().map(({ strength }) => strength));

describe("gusts", () => {
    it("open the clouds where the pointer is, for as long as it's there", () => {
        const gusts = new Gusts();
        gusts.follow(50, 20, false);
        pass(gusts, 5);
        expect(gusts.list().at(-1)).toMatchObject({ x: 50, z: 20, strength: 1 });
    });

    it("leave a wake that closes", () => {
        const gusts = new Gusts();
        for (let x = 0; x <= 600; x += 10) {
            gusts.follow(x, 0, false);
            pass(gusts, FRAME);
        }
        expect(gusts.list().length).toBeGreaterThan(2);
        expect(gusts.list().length).toBeLessThanOrEqual(MOST_GUSTS);
        gusts.release();
        pass(gusts, 2);
        expect(gusts.list()).toEqual([]);
    });

    it("stay open for a while after a touch, but not after a mouse", () => {
        const after = (isTouch: boolean) => {
            const gusts = new Gusts();
            gusts.follow(0, 0, isTouch);
            pass(gusts, 1);
            gusts.release();
            pass(gusts, 2);
            return strongest(gusts);
        };
        expect(after(true)).toBe(1);
        expect(after(false)).toBe(0);
    });

    it("never grow past what the shader has room for", () => {
        const gusts = new Gusts();
        for (let tap = 0; tap < 30; tap++) {
            gusts.follow(tap * 500, 0, true);
            pass(gusts, FRAME * 2);
            gusts.release();
            expect(gusts.list().length).toBeLessThanOrEqual(MOST_GUSTS);
        }
    });
});
