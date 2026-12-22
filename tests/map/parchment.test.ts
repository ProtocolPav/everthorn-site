import { describe, expect, it } from "vitest";

import { parchmentAt, roughness, type ParchmentSpot } from "@/components/features/map/lib/parchment";

const NAMES = ["Projects", "Players", "Landmarks", "Farms", "Shops", "Regions"];

// The panel's real layout: 270px wide, three to a row, the middle column 12px lower
const scene = (hidden: (index: number) => number): ParchmentSpot[] =>
    NAMES.map((name, i) => ({
        x: 45 + (i % 3) * 90,
        y: 42 + Math.floor(i / 3) * 84 + (i % 3 === 1 ? 12 : 0),
        nameWidth: name.length * 7.2,
        hidden: hidden(i),
    }));

const at = (x: number, y: number, spots: ParchmentSpot[]) =>
    parchmentAt(x, y, spots, spots.map((_, pin) => roughness(x, y, pin)));

describe("parchmentAt", () => {
    it("keeps every hidden pin and name on parchment, whatever else is shown", () => {
        for (let shown = 0; shown < 2 ** NAMES.length; shown++) {
            const spots = scene((i) => ((shown >> i) & 1 ? 0 : 1));
            for (const { x, y, nameWidth } of spots.filter((spot) => spot.hidden)) {
                for (let dx = -nameWidth / 2; dx <= nameWidth / 2; dx += 4) {
                    for (const dy of [16, 24, 32]) expect(at(x + dx, y + dy, spots)).toBeGreaterThan(0);
                }
                for (const dx of [-16, 0, 16]) expect(at(x + dx, y - 14, spots)).toBeGreaterThan(0);
            }
        }
    });

    it("keeps every shown pin on the map, whatever else is hidden", () => {
        for (let shown = 1; shown < 2 ** NAMES.length; shown++) {
            const spots = scene((i) => ((shown >> i) & 1 ? 0 : 1));
            for (const { x, y } of spots.filter((spot) => !spot.hidden)) {
                for (const dx of [-16, 0, 16]) expect(at(x + dx, y - 14, spots)).toBeLessThan(0);
            }
        }
    });

    it("covers everything, without gaps, when every pin is hidden", () => {
        const spots = scene(() => 1);
        for (let x = 0; x <= 270; x += 6) for (let y = 0; y <= 188; y += 6) expect(at(x, y, spots)).toBeGreaterThan(0);
    });

    it("spreads the colour outwards from a pin that's being shown", () => {
        const spots = scene((i) => (i === 0 ? 0.5 : 1));
        expect(at(45, 28, spots)).toBeLessThan(at(4, 28, spots));
    });
});
