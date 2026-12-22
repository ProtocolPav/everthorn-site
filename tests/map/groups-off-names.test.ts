import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import type Geometry from "ol/geom/Geometry";
import VectorSource from "ol/source/Vector";

import { MAP_REGIONS } from "@/components/features/map/config/preview-places";
import { CLUSTER_REGION, ZoomCluster } from "@/components/features/map/core/zoom-cluster";
import { clusterRadius, fewestInGroup } from "@/components/features/map/lib/cluster-radius";
import { minecraftViewProjection } from "@/components/features/map/lib/projections";
import { measureName } from "@/components/features/map/lib/region-names";
import { shapeRegions } from "@/components/features/map/lib/regions";

const HALF_BLOCK = 16;
/** The same list each time, so the names only have to find their spots once. */
const NO_PINS: number[][] = [];

// Names are measured on a canvas, and groups shouldn't take time to move
beforeAll(() => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    const context = { measureText: () => ({ width: 7.5 }) };
    vi.stubGlobal("document", { fonts: [], createElement: () => ({ getContext: () => context }) });
});
afterAll(() => vi.unstubAllGlobals());

/** The names with a group on them, at every zoom from far out to close up. */
function coveredNames(showsAll: boolean) {
    const regions = shapeRegions(MAP_REGIONS, NO_PINS, showsAll);
    // A crowd on every name, some of it on the very same spot
    const spots = regions.flatMap(({ name: { x, z } }) => [-30, -8, 0, 0, 0, 8, 30].flatMap((off) => [[x + off, z], [x + off, z + 3]]));
    const pins = spots.map((spot) => new Feature<Geometry>(new Point(spot)));
    const source = new ZoomCluster({ source: new VectorSource({ features: pins }), distanceForZoom: clusterRadius, fewestForZoom: fewestInGroup });
    source.setRegions(regions);

    const covered = new Set<string>();
    const seen = new Set<string>();
    for (let zoom = -2.9; zoom < 2; zoom += 0.1) {
        const resolution = 2 ** -zoom;
        source.loadFeatures([-9000, -9000, 9000, 9000], resolution, minecraftViewProjection);
        const groups = source.getFeatures().filter((group) => (group.get("features") as Feature[]).length > 1 && !group.get(CLUSTER_REGION));
        for (const shape of regions) {
            const layout = source.crowded.has(shape.region.id) ? null : measureName(shape, 1 / resolution, false);
            if (!layout) continue;
            seen.add(shape.region.name);
            for (const group of groups) {
                const [x, z] = (group.getGeometry() as Point).getCoordinates();
                const isOver =
                    Math.abs(x - shape.name.x) / resolution < layout.width / 2 + HALF_BLOCK &&
                    Math.abs(z - shape.name.z) / resolution < layout.size / 2 + HALF_BLOCK;
                if (isOver) covered.add(`${shape.region.name} at ${zoom.toFixed(1)}`);
            }
        }
    }
    return { covered: [...covered], seen };
}

// Goes through many zooms, which takes seconds on a busy computer
describe("groups and the names of regions", { timeout: 30_000 }, () => {
    it("never overlap, also for names that appear between two zoom levels", () => {
        const { covered, seen } = coveredNames(false);
        expect(seen).toContain("Old Town");
        expect(covered).toEqual([]);
    });

    it("never overlap while every region shows", () => {
        expect(coveredNames(true).covered).toEqual([]);
    });
});
