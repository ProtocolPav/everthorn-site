import { describe, expect, it } from "vitest";

import { previewTiles } from "@/components/features/map/lib/tiles";

describe("previewTiles", () => {
    it("uses one tile when the window fits inside it", () => {
        // Zoom 6 is one block per pixel, so block 128, 128 is the middle of tile 0, 0
        expect(previewTiles([128, 128], 6, 140, 92)).toEqual([{ z: 6, x: 0, y: 0, left: -128, top: -128 }]);
    });

    it("covers the window when it crosses tile edges, north and west included", () => {
        const tiles = previewTiles([0, 0], 6, 140, 92);
        expect(tiles.map(({ x, y }) => [x, y])).toEqual([[-1, -1], [0, -1], [-1, 0], [0, 0]]);
        expect(tiles[0]).toMatchObject({ left: -256, top: -256 });
    });

    it("stays within the zoom levels that have tiles", () => {
        expect(previewTiles([0, 0], 12, 10, 10)[0].z).toBe(8);
        expect(previewTiles([0, 0], 0, 10, 10)[0].z).toBe(1);
    });
});
