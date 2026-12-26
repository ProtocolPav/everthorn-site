import { describe, expect, it } from "vitest";

import { FRAME_WIDTH, zoomForWidth, zoomFromWidth } from "@/components/features/map/lib/frame-view.ts";

/** Blocks across, where zoom 0 is a block a pixel. */
const blocks = (zoom: number, width: number) => width / 2 ** zoom;

describe("a map frame", () => {
    it.each([340, 358, 680, 1000])("shows the same land when it's %i wide", (width) => {
        expect(blocks(zoomForWidth(1, width), width)).toBeCloseTo(blocks(1, FRAME_WIDTH));
    });

    it("saves what it was opened with", () => {
        expect(zoomFromWidth(zoomForWidth(-1.25, 358), 358)).toBe(-1.25);
    });
});
