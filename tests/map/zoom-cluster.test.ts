import { describe, expect, it } from "vitest";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import type Geometry from "ol/geom/Geometry";
import VectorSource from "ol/source/Vector";

import { ZoomCluster } from "@/components/features/map/core/zoom-cluster";
import { clusterRadius, fewestInGroup } from "@/components/features/map/lib/cluster-radius";
import { minecraftViewProjection } from "@/components/features/map/lib/projections";
import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { shapeRegions } from "@/components/features/map/lib/regions";

function groupsOf(spots: number[][], legacyZoom: number, byRegion = false) {
    const pins = spots.map((spot) => new Feature<Geometry>(new Point(spot)));
    const source = new ZoomCluster({ source: new VectorSource({ features: pins }), distanceForZoom: clusterRadius, fewestForZoom: fewestInGroup });
    source.setRegions(byRegion ? shapeRegions(MAP_REGIONS, []) : null);
    source.loadFeatures([-5000, -5000, 5000, 5000], 2 ** -legacyZoom, minecraftViewProjection);
    return source.getFeatures().map((group) => ({
        pins: (group.get("features") as Feature[]).length,
        at: (group.getGeometry() as Point).getCoordinates(),
    }));
}

/** How many pins each group has, largest first. */
const groupSizes = (...args: Parameters<typeof groupsOf>) => groupsOf(...args).map(({ pins }) => pins).sort((a, b) => b - a);

const row = (count: number, apart: number) => Array.from({ length: count }, (_, i) => [i * apart, 0]);

describe("groups", () => {
    it("sit in the middle of their pins, and lone pins where they are", () => {
        expect(groupsOf([...row(5, 2), [300, 40]], 0).sort((a, b) => b.pins - a.pins)).toEqual([
            { pins: 5, at: [4, 0] },
            { pins: 1, at: [300, 40] },
        ]);
    });

    it("never take two pins, and three only from afar", () => {
        for (const byRegion of [false, true]) {
            for (const zoom of [-2, 0, 2]) expect(groupSizes(row(2, 2), zoom, byRegion)).toEqual([1, 1]);
            expect(groupSizes(row(3, 2), -1, byRegion)).toEqual([3]);
            expect(groupSizes(row(3, 2), 0, byRegion)).toEqual([1, 1, 1]);
        }
    });

    it("take a larger crowd up close", () => {
        expect(groupSizes(row(5, 2), 0)).toEqual([5]);
        expect(groupSizes(row(5, 2), 1)).toEqual([1, 1, 1, 1, 1]);
        expect(groupSizes(row(7, 1), 1)).toEqual([7]);
    });

    it("show pins on the same spot as one up close", () => {
        expect(groupSizes([[0, 0], [0, 1], [8, 0]], 1)).toEqual([2, 1]);
        expect(groupSizes([[0, 0], [0, 1]], -1)).toEqual([1, 1]);
    });

    it("become one when they would overlap, with the pins behind them", () => {
        const crowd = (x: number) => row(4, 1).map(([offset]) => [x + offset, 0]);
        expect(groupSizes([...crowd(0), ...crowd(25)], 0)).toEqual([8]);
        expect(groupSizes([...crowd(0), ...crowd(60)], 0)).toEqual([4, 4]);
    });
});
