import { describe, expect, it } from "vitest";

import { DEFAULT_PINS } from "@/components/features/map/config/map-defaults";
import { PIN_HEIGHT, PINS_PER_ROW, ROOM_BELOW, spotOf } from "@/components/features/map/lib/pin-spots";

const WIDTH = 270;
const HEIGHT = Math.ceil(DEFAULT_PINS.length / PINS_PER_ROW) * PIN_HEIGHT + ROOM_BELOW;

// As measured in the browser, with Players showing a two-digit count
const LABEL_WIDTHS: Record<string, number> = { projects: 64, players: 90, relics: 76, farms: 46, shops: 48, regions: 58 };

const boxes = DEFAULT_PINS.flatMap(({ id }, index) => {
    const { x, y } = spotOf(index, WIDTH);
    const half = LABEL_WIDTHS[id] / 2;
    return [
        { id, left: x - 18, right: x + 18, top: y - 34, bottom: y + 10 },
        { id, left: x - half, right: x + half, top: y + 14, bottom: y + 34 },
    ];
});

describe("spotOf", () => {
    it("keeps every pin and name inside the scene", () => {
        for (const box of boxes) {
            expect(box.left, box.id).toBeGreaterThanOrEqual(4);
            expect(box.right, box.id).toBeLessThanOrEqual(WIDTH - 4);
            expect(box.top, box.id).toBeGreaterThanOrEqual(4);
            expect(box.bottom, box.id).toBeLessThanOrEqual(HEIGHT - 4);
        }
    });

    it("keeps clear space between neighbours", () => {
        for (const a of boxes) {
            for (const b of boxes.filter(({ id }) => id !== a.id)) {
                const apart = Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
                expect(apart, `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(6);
            }
        }
    });
});
