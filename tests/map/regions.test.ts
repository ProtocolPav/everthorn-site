import { describe, expect, it } from "vitest";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import type Geometry from "ol/geom/Geometry";
import VectorSource from "ol/source/Vector";

import { CLUSTER_REGION, ZoomCluster } from "@/components/features/map/core/zoom-cluster";
import { fromLegacyZoom, minecraftViewProjection } from "@/components/features/map/lib/projections";
import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { isInside, regionAt, shapeRegions } from "@/components/features/map/lib/regions";

const REGIONS = shapeRegions(MAP_REGIONS, []);
const EVERYWHERE = [-5000, -5000, 5000, 5000];

/** Spots on both sides of a region's western border, and one near its eastern border. */
function acrossTheBorder() {
    const { border, name } = REGIONS[0];
    const walk = (step: number) => {
        let x = name.x;
        while (isInside([x + step, name.z], border)) x += step;
        return x;
    };
    const west = walk(-2);
    return { border, inside: [west + 4, name.z], outside: [west - 6, name.z], far: [walk(2) - 4, name.z] };
}

function groupsOf(spots: number[][], legacyZoom: number, byRegion: boolean) {
    const pins = spots.map((spot) => new Feature<Geometry>(new Point(spot)));
    const source = new ZoomCluster({ source: new VectorSource({ features: pins }), distanceForZoom: () => 50 });
    source.setRegions(byRegion ? REGIONS : null);
    source.loadFeatures(EVERYWHERE, 2 ** -legacyZoom, minecraftViewProjection);
    return source.getFeatures().map((group) => ({
        pins: (group.get("features") as Feature[]).length,
        region: group.get(CLUSTER_REGION)?.region.id as string | undefined,
    }));
}

describe("regionAt", () => {
    it("follows the border that's drawn", () => {
        const { border, inside, outside } = acrossTheBorder();
        expect(isInside(inside, border)).toBe(true);
        expect(isInside(outside, border)).toBe(false);
        expect(regionAt(inside, REGIONS)).toBe(REGIONS[0]);
    });
});

describe("the made-up regions", () => {
    it("hardly overlap, and leave some land without a region", () => {
        const spots = Array.from({ length: 90 * 90 }, (_, i) => [(i % 90) * 50 - 2225, Math.floor(i / 90) * 50 - 2225]);
        const inside = spots.map((spot) => REGIONS.filter(({ border }) => isInside(spot, border)).length);
        expect(inside.filter((count) => count > 1).length / spots.length).toBeLessThan(0.01);
        expect(regionAt([-1000, 1600], REGIONS)).toBeUndefined();
    });
});

describe("grouping by region", () => {
    const { inside, outside, far } = acrossTheBorder();

    it("groups across borders when the regions are ignored", () => {
        expect(groupsOf([inside, outside], -1, false)).toEqual([{ pins: 2, region: undefined }]);
    });

    it("keeps groups inside their region", () => {
        expect(groupsOf([inside, inside, outside], -1, true).map((group) => group.pins)).toEqual([2, 1]);
    });

    it("gathers all of a region when zoomed out, and lets go of it when zoomed in", () => {
        const id = REGIONS[0].region.id;
        expect(groupsOf([inside, far, outside], -3, true)).toEqual([
            { pins: 2, region: id },
            { pins: 1, region: undefined },
        ]);
        expect(groupsOf([inside, far], -1, true).map((group) => group.region)).toEqual([undefined, undefined]);
    });

    it("gathers a region's pins where its name is", () => {
        const pins = [inside, far].map((spot) => new Feature<Geometry>(new Point(spot)));
        const source = new ZoomCluster({ source: new VectorSource({ features: pins }), distanceForZoom: () => 50 });
        source.setRegions(REGIONS);
        source.loadFeatures(EVERYWHERE, 8, minecraftViewProjection);
        const [group] = source.getFeatures();
        expect((group.getGeometry() as Point).getCoordinates()).toEqual([REGIONS[0].name.x, REGIONS[0].name.z]);
    });

    it("leaves a lone pin as it is", () => {
        expect(groupsOf([inside], fromLegacyZoom(-3) - 6, true)).toEqual([{ pins: 1, region: undefined }]);
    });
});
