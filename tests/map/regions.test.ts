import { describe, expect, it } from "vitest";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import type Geometry from "ol/geom/Geometry";
import VectorSource from "ol/source/Vector";

import { CLUSTER_REGION, ZoomCluster } from "@/components/features/map/core/zoom-cluster";
import { fromLegacyZoom, minecraftViewProjection } from "@/components/features/map/lib/projections";
import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { NEW_REGION } from "@/components/features/map/config/region-looks";
import { isInParts, liesIn, outlinesOf } from "@/components/features/map/lib/region-shape";
import { pinRegionAt, regionsAt, shapeRegions } from "@/components/features/map/lib/regions";
import type { Corner, Region } from "@/components/features/map/types";

const REGIONS = shapeRegions(MAP_REGIONS, []);
const EVERYWHERE = [-5000, -5000, 5000, 5000];

/** Spots on both sides of a region's western border, and one near its eastern border. */
function acrossTheBorder() {
    const { border, name } = REGIONS[0];
    const walk = (step: number) => {
        let x = name.x;
        while (isInParts([x + step, name.z], border)) x += step;
        return x;
    };
    const west = walk(-2);
    return { border, inside: [west + 4, name.z], outside: [west - 6, name.z], far: [walk(2) - 4, name.z] };
}

function groupsOf(spots: number[][], legacyZoom: number, byRegion: boolean, regions = REGIONS) {
    const pins = spots.map((spot) => new Feature<Geometry>(new Point(spot)));
    const source = new ZoomCluster({ source: new VectorSource({ features: pins }), distanceForZoom: () => 50 });
    source.setRegions(byRegion ? regions : null);
    source.loadFeatures(EVERYWHERE, 2 ** -legacyZoom, minecraftViewProjection);
    return source.getFeatures().map((group) => ({
        pins: (group.get("features") as Feature[]).length,
        region: group.get(CLUSTER_REGION)?.region.id as string | undefined,
    }));
}

describe("regionsAt", () => {
    it("follows the border that's drawn", () => {
        const { border, inside, outside } = acrossTheBorder();
        expect(isInParts(inside, border)).toBe(true);
        expect(isInParts(outside, border)).toBe(false);
        expect(regionsAt(inside, REGIONS)).toContain(REGIONS[0]);
    });
});

describe("the made-up regions", () => {
    it("hardly overlap, and leave some land without a region", () => {
        const spots = Array.from({ length: 90 * 90 }, (_, i) => [(i % 90) * 50 - 2225, Math.floor(i / 90) * 50 - 2225]);
        const apart = REGIONS.filter(({ region }) => !MAP_REGIONS.some((other) => other !== region && liesIn(region.parts, other.parts)));
        const inside = spots.map((spot) => apart.filter(({ border }) => isInParts(spot, border)).length);
        expect(inside.filter((count) => count > 1).length / spots.length).toBeLessThan(0.01);
        expect(regionsAt([-1000, 1600], REGIONS)).toEqual([]);
    }, 20_000); // Checks 8100 spots, which is slow on CI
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

const square = (x: number, z: number, size: number): Corner[] => [[x, z], [x + size, z], [x + size, z + size], [x, z + size]];
const make = (id: string, outline: Corner[], more: Partial<Region> = {}): Region => ({ ...NEW_REGION, id, name: id, color: "#fff", parts: [{ outline, holes: [] }], ...more });

describe("a region inside another", () => {
    const kingdom = make("kingdom", square(0, 0, 1000));
    const town = (more: Partial<Region>, showsAll = true) => shapeRegions([make("town", square(300, 300, 200), more), kingdom], [], showsAll);
    const inTown = [[400, 400], [404, 400], [408, 400]];
    const around = [[250, 400], [246, 400]];
    const FAR = -3;

    it("is drawn on top, and found first", () => {
        expect(town({}).map(({ region }) => region.id)).toEqual(["kingdom", "town"]);
        expect(regionsAt([400, 400], town({})).map(({ region }) => region.id)).toEqual(["town", "kingdom"]);
    });

    it("gathers its own pins", () => {
        expect(groupsOf([...inTown, ...around], FAR, true, town({}))).toEqual([
            { pins: 3, region: "town" },
            { pins: 2, region: "kingdom" },
        ]);
    });

    it("leaves its pins to the region around it until it shows", () => {
        expect(groupsOf([...inTown, ...around], FAR, true, town({}, false))).toEqual([{ pins: 5, region: "kingdom" }]);
        const atTown = (resolution: number) => pinRegionAt([400, 400], town({}, false), resolution)?.region.id;
        expect([8, 2, 1].map(atTown)).toEqual(["kingdom", "kingdom", "town"]);
    });

    it("can leave its pins to the region around it", () => {
        expect(groupsOf([...inTown, ...around], FAR, true, town({ pins: "around" }))).toEqual([{ pins: 5, region: "kingdom" }]);
        expect(pinRegionAt([400, 400], shapeRegions([make("alone", square(300, 300, 200), { pins: "around" })], []))).toBeUndefined();
    });

    it("can never group its pins", () => {
        const loose = groupsOf([...inTown, ...around], FAR, true, town({ pins: "loose" }));
        expect(loose.map(({ pins }) => pins).sort()).toEqual([1, 1, 1, 2]);
    });

    it("doesn't gather pins in a name that's hidden", () => {
        const groups = groupsOf([...inTown, ...around], FAR, true, town({ name_size: 0 }));
        expect(groups.map(({ region }) => region)).toEqual([undefined, "kingdom"]);
    });
});

describe("shapeRegions", () => {
    const left = make("left", square(0, 0, 400));
    const right = make("right", square(400, 0, 400), { style: { ...NEW_REGION.style, wander: 0 } });

    it("draws a shared side the same for both, as calm as the calmest", () => {
        const [one] = shapeRegions([left, right], []);
        expect(outlinesOf(one.border)[0].filter(([x, z]) => Math.abs(x - 400) < 30 && z > 30 && z < 370)).toEqual([]);
        const [alone] = shapeRegions([left], []);
        expect(outlinesOf(alone.border)[0].filter(([x, z]) => Math.abs(x - 400) < 30 && z > 30 && z < 370)).not.toEqual([]);
    });

    it("puts a name where it was dragged, as large as before", () => {
        const [auto] = shapeRegions([left], []);
        const [placed] = shapeRegions([{ ...left, name_spot: [50, 60] }], []);
        expect(placed.name).toEqual({ x: 50, z: 60, width: auto.name.width });
    });
});
