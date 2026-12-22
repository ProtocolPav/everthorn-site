import { describe, expect, it } from "vitest";

import { spotOf } from "@/components/features/map/lib/pin-spots";
import { createParchment } from "@/components/features/map/lib/parchment";

const NAMES = ["Projects", "Players", "Landmarks", "Farms", "Shops", "Regions"];

// The panel's real layout, 270px wide
const GRID = { columns: 135, rows: 95, block: 2 };
const SPOTS = NAMES.map((name, i) => ({ ...spotOf(i, 270), nameWidth: name.length * 7.2 }));
const parchment = createParchment(GRID, SPOTS);

const read = (amounts: Float32Array, x: number, y: number) =>
    amounts[Math.round(y / GRID.block) * GRID.columns + Math.round(x / GRID.block)];

describe("createParchment", () => {
    it("keeps every hidden pin and name on parchment, whatever else is shown", () => {
        for (let shown = 0; shown < 2 ** NAMES.length; shown++) {
            const hidden = NAMES.map((_, i) => ((shown >> i) & 1 ? 0 : 1));
            const amounts = parchment(hidden);
            for (const { x, y, nameWidth } of SPOTS.filter((_, i) => hidden[i])) {
                for (let dx = -nameWidth / 2; dx <= nameWidth / 2; dx += 4) {
                    for (const dy of [16, 24, 32]) expect(read(amounts, x + dx, y + dy)).toBeGreaterThan(0);
                }
                for (const dx of [-16, 0, 16]) expect(read(amounts, x + dx, y - 14)).toBeGreaterThan(0);
            }
        }
    });

    it("keeps every shown pin on the map, whatever else is hidden", () => {
        for (let shown = 1; shown < 2 ** NAMES.length; shown++) {
            const hidden = NAMES.map((_, i) => ((shown >> i) & 1 ? 0 : 1));
            const amounts = parchment(hidden);
            for (const { x, y } of SPOTS.filter((_, i) => !hidden[i])) {
                for (const dx of [-16, 0, 16]) expect(read(amounts, x + dx, y - 14)).toBeLessThan(0);
            }
        }
    });

    it("covers everything, without gaps, when every pin is hidden", () => {
        expect(Math.min(...parchment(NAMES.map(() => 1)))).toBeGreaterThan(0);
    });

    it("spreads the colour outwards from a pin that's being shown", () => {
        const amounts = parchment(NAMES.map((_, i) => (i === 0 ? 0.5 : 1)));
        expect(read(amounts, SPOTS[0].x, 28)).toBeLessThan(read(amounts, 4, 28));
    });

    it("gives the same picture after an animation as when it starts there", () => {
        const animated = createParchment(GRID, SPOTS);
        for (const amount of [1, 0.6, 0.2, 0]) animated(NAMES.map((_, i) => (i === 2 ? amount : 1)));
        const end = NAMES.map((_, i) => (i === 2 ? 0 : 1));
        expect(animated(end)).toEqual(createParchment(GRID, SPOTS)(end));
    });
});
