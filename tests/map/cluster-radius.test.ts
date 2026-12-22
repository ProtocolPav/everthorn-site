import { describe, expect, it } from "vitest";

import { clusterRadius, fewestInGroup } from "@/components/features/map/lib/cluster-radius";
import { MAP_ZOOM, fromLegacyZoom } from "@/components/features/map/lib/projections";

describe("clusterRadius", () => {
    it("keeps wide groups when zoomed all the way out", () => {
        expect(clusterRadius(MAP_ZOOM.min)).toBe(50);
        expect(clusterRadius(fromLegacyZoom(-4))).toBe(50);
    });

    it("shrinks step by step while zooming in, then stays small", () => {
        expect([-3, -2, -1, 0].map((zoom) => clusterRadius(fromLegacyZoom(zoom)))).toEqual([42, 34, 26, 20]);
        expect(clusterRadius(MAP_ZOOM.max)).toBe(20);
    });
});

describe("fewestInGroup", () => {
    it("takes three from afar, and a larger crowd up close", () => {
        expect([-3, -1, 0, 1, 6].map((zoom) => fewestInGroup(fromLegacyZoom(zoom)))).toEqual([3, 3, 4, 6, 6]);
    });
});
