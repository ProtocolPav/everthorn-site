import { describe, expect, it } from "vitest";

import { clusterRadius } from "@/components/features/map/lib/cluster-radius";
import { MAP_ZOOM, fromLegacyZoom } from "@/components/features/map/lib/projections";

describe("clusterRadius", () => {
    it("keeps wide groups when zoomed all the way out", () => {
        expect(clusterRadius(MAP_ZOOM.min)).toBe(50);
        expect(clusterRadius(fromLegacyZoom(-4))).toBe(50);
    });

    it("shrinks step by step while zooming in, then stays small", () => {
        expect([-3, -2, -1, 0].map((zoom) => clusterRadius(fromLegacyZoom(zoom)))).toEqual([38, 26, 20, 20]);
        expect(clusterRadius(MAP_ZOOM.max)).toBe(20);
    });
});
