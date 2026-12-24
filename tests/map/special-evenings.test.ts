import { describe, expect, it } from "vitest";

import { SPECIALS, specialOn } from "@/components/features/map/lib/special-evenings.ts";

const MINUTE_MS = 60_000;
const WEEKS = 26;

/** Every special evening of half a year, by when it begins. */
function evenings() {
    const found: { begins: Date; id: string; minutes: number }[] = [];
    const start = Date.UTC(2026, 0, 5);
    for (let i = 0; i < (WEEKS * 7 * 24 * 60) / 5; i++) {
        const now = new Date(start + i * 5 * MINUTE_MS);
        const id = specialOn(now);
        if (!id) continue;
        const last = found.at(-1);
        if (last && now.getTime() - last.begins.getTime() < 3 * 60 * MINUTE_MS) last.minutes += 5;
        else found.push({ begins: now, id, minutes: 5 });
    }
    return found;
}

describe("special evenings", () => {
    const all = evenings();

    it("come twice a week, for an hour in the evening", () => {
        expect(all).toHaveLength(WEEKS * 2);
        for (const { begins, minutes } of all) {
            expect(begins.getUTCHours()).toBeGreaterThanOrEqual(18);
            expect(begins.getUTCHours()).toBeLessThan(21);
            expect(Math.abs(minutes - 60)).toBeLessThanOrEqual(5);
        }
    });

    it("bring something else each time, until everything had its turn", () => {
        const counts = SPECIALS.map((id) => all.filter((evening) => evening.id === id).length);
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(2);
    });
});
