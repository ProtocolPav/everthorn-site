import { describe, expect, it } from "vitest";

import { DAY } from "@/components/features/map/lib/daylight.ts";
import { effectOf, effectsAt } from "@/components/features/map/lib/effects.ts";
import { PREVIEW_IDS, beginningOf, previewOf } from "@/components/features/map/lib/preview-events.ts";

describe("preview events", () => {
    it("bring everything they promise within a day", () => {
        for (const id of PREVIEW_IDS) {
            const { wants, special, server } = previewOf(id);
            const { now, ticks } = beginningOf(id, 61718);
            const seen = new Set(
                Array.from({ length: 48 }, (_, half) => effectsAt({ now, ticks: ticks + half * 500, weather: "clear", special, server })).flat(),
            );
            for (const effect of wants) expect(seen, `${id}: ${effect}`).toContain(effect);
        }
    });

    it("begin just before something happens", () => {
        const { ticks } = beginningOf("disco", 100);
        expect(ticks % DAY).toBe(effectOf("disco").during![0] - 200);
        expect(Math.floor(ticks / DAY)).toBe(101);
    });
});
