import { describe, expect, it } from "vitest";

import { createThorny, getThornyPose, moveThorny, type ThornyPose, type ThornyState } from "@/components/layout/footer/thorny-moves.ts";

const FRAME_MS = 50;

interface Scene {
    canBeHungry?: boolean;
    isReaching?: boolean;
    isTouch?: boolean;
}

/** Runs Thorny for a while and gives back every frame. */
function play(thorny: ThornyState, from: number, ms: number, { canBeHungry = true, isReaching = false, isTouch = false }: Scene = {}) {
    const frames: ThornyPose[] = [];
    for (let now = from; now < from + ms; now += FRAME_MS) {
        moveThorny(thorny, { now, elapsed: FRAME_MS, canBeHungry, isReaching, isTouch });
        frames.push(getThornyPose(thorny, now));
    }
    return frames;
}

describe("Thorny", () => {
    it("waits hungrily for members until someone reaches for the button", () => {
        const thorny = createThorny();
        play(thorny, 0, 5000);
        expect(thorny.act).toBe("hungry");
        expect(getThornyPose(thorny, 5000).isRoseOpen).toBe(false);
    });

    it("catches the cup, chews it in three bites and is happy", () => {
        const thorny = createThorny();
        const frames = play(thorny, 1000, 2500, { isReaching: true });
        expect(frames.some((frame) => frame.cup !== null)).toBe(true);
        expect(frames.some((frame) => frame.crumbs.length > 0)).toBe(true);
        expect(frames.some((frame) => frame.up > 3)).toBe(true);
        expect(frames.some((frame) => frame.hearts.length > 0)).toBe(true);
        expect(thorny.act).toBe("happy");
    });

    it("gets hungry again some time after the pointer has left", () => {
        const thorny = createThorny();
        play(thorny, 1000, 2500, { isReaching: true });
        play(thorny, 3500, 6000);
        expect(thorny.act).toBe("hungry");
    });

    it("is always happy for visitors, and hops when they reach for Join", () => {
        const thorny = createThorny();
        const waiting = play(thorny, 0, 3000, { canBeHungry: false });
        expect(waiting.every((frame) => frame.cup === null && frame.up <= 1)).toBe(true);
        const reaching = play(thorny, 3000, 1000, { canBeHungry: false, isReaching: true });
        expect(reaching.some((frame) => frame.up > 3)).toBe(true);
    });

    it("gets a treat by themselves on a touch screen", () => {
        const thorny = createThorny();
        const frames = play(thorny, 0, 4000, { isTouch: true });
        expect(frames.some((frame) => frame.cup !== null)).toBe(true);
    });

    it("only ever stands on whole pixels", () => {
        const frames = play(createThorny(), 0, 6000, { isReaching: true });
        for (const { up, feetUp, jaw, ears, tail, crumbs, hearts } of frames) {
            const positions = [up, feetUp, jaw, ears, ...tail, ...crumbs.flatMap(({ x, y }) => [x, y]), ...hearts.flatMap(({ x, y }) => [x, y])];
            expect(positions.every(Number.isInteger)).toBe(true);
        }
    });
});
