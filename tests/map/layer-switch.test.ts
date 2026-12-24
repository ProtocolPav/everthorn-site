import { describe, expect, it } from "vitest";

import { chunkLook, chunksPerSide } from "@/components/features/map/lib/chunk-look";
import { land, pickLayer, startFalling } from "@/components/features/map/lib/layer-stack";
import { FROM_THE_MIDDLE, createPatches, createTurns } from "@/components/features/map/lib/switch-pattern";

const OVERWORLD = [{ key: 0, layer: "overworld", falling: true }];
const names = (stack: { layer: string }[]) => stack.map((entry) => entry.layer);

describe("switching layers", () => {
    it("keeps the old layer until the new one has landed", () => {
        const picked = pickLayer(OVERWORLD, "nether");
        expect(names(picked)).toEqual(["overworld", "nether"]);
        expect(names(land(startFalling(picked, 1), 1))).toEqual(["nether"]);
    });

    it("forgets a layer that hadn't started falling yet", () => {
        const picked = pickLayer(OVERWORLD, "nether");
        expect(names(pickLayer(picked, "the_end"))).toEqual(["overworld", "the_end"]);
        expect(names(pickLayer(picked, "overworld"))).toEqual(["overworld"]);
    });

    it("falls over a layer that's still falling, with a key of its own", () => {
        const falling = startFalling(pickLayer(OVERWORLD, "nether"), 1);
        const back = pickLayer(falling, "overworld");
        expect(names(back)).toEqual(["overworld", "nether", "overworld"]);
        expect(new Set(back.map((entry) => entry.key)).size).toBe(3);
        // The one in the middle landing doesn't take the top one away
        expect(names(land(back, 1))).toEqual(["nether", "overworld"]);
    });

    it("changes nothing when the same layer is picked again", () => {
        expect(pickLayer(OVERWORLD, "overworld")).toBe(OVERWORLD);
    });
});

describe("chunkLook", () => {
    const looks = Array.from({ length: 101 }, (_, i) => chunkLook(i / 100, false));

    it("only ever grows, and never past its own place", () => {
        expect(looks[0].scale).toBe(0);
        expect(looks[100]).toEqual({ scale: 1, opacity: 1 });
        for (let i = 1; i <= 100; i++) expect(looks[i].scale).toBeGreaterThanOrEqual(looks[i - 1].scale);
        expect(Math.max(...looks.map((look) => look.scale))).toBe(1);
    });

    it("closes the last thin gap quickly", () => {
        const thin = looks.filter((look) => look.scale > 0.9 && look.scale < 1);
        expect(thin.length).toBeLessThanOrEqual(6);
    });

    it("only fades with reduced motion", () => {
        expect(chunkLook(0.5, true)).toEqual({ scale: 1, opacity: 0.5 });
    });
});

describe("chunksPerSide", () => {
    it("keeps chunks about the same size on screen", () => {
        expect(chunksPerSide(80)).toBe(1);
        expect(chunksPerSide(256)).toBe(4);
        expect(chunksPerSide(4096)).toBe(64);
    });
});

describe("the order in which a layer takes over", () => {
    it.each([[1440, 900], [390, 844]])("always uses the whole time on a %i by %i screen", (width, height) => {
        for (const pattern of [FROM_THE_MIDDLE, ...Array.from({ length: 10 }, createPatches)]) {
            const turnOf = createTurns(pattern, [width, height]);
            const turns: number[] = [];
            for (let x = 0; x <= width; x += 15) for (let y = 0; y <= height; y += 15) turns.push(turnOf(x, y));
            expect(Math.min(...turns)).toBeLessThan(0.1);
            expect(Math.max(...turns)).toBeGreaterThan(0.9);
        }
    });

    it("starts in the middle for pins that are turned on", () => {
        const turnOf = createTurns(FROM_THE_MIDDLE, [1000, 600]);
        expect(turnOf(500, 300)).toBe(0);
        expect(turnOf(0, 0)).toBeCloseTo(1);
    });
});
