import { describe, expect, it } from "vitest";

import { clusterRadius } from "@/components/features/map/lib/cluster-radius";
import { arrivalZoom, flightZoom, openingZoom } from "@/components/features/map/lib/visit-camera";

describe("arrivalZoom", () => {
    it("comes close enough, and otherwise keeps the zoom", () => {
        expect(arrivalZoom({ x: 0, z: 0 }, [], 2)).toBe(7);
        expect(arrivalZoom({ x: 0, z: 0 }, [], 8.4)).toBe(8.4);
        expect(arrivalZoom({ x: 0, z: 0 }, [], 12)).toBe(9);
    });

    it("goes closer until the pin leaves its group", () => {
        const crowd = Array.from({ length: 8 }, (_, i) => ({ x: 4, z: i }));
        const zoom = arrivalZoom({ x: 0, z: 0 }, [...crowd, { x: 900, z: 0 }], 7);
        expect(zoom).toBeGreaterThan(7);
        expect(4).toBeGreaterThan(clusterRadius(zoom) * 2 ** (6 - zoom));
    });

    it("stays when the pins around it are too few to group", () => {
        expect(arrivalZoom({ x: 0, z: 0 }, [{ x: 8, z: 0 }, { x: 0, z: 8 }], 7)).toBe(7);
        const crowd = Array.from({ length: 6 }, (_, i) => ({ x: 8, z: i }));
        expect(arrivalZoom({ x: 0, z: 0 }, crowd, 7)).toBeGreaterThan(7);
    });

    it("doesn't go closer when that never happens", () => {
        expect(arrivalZoom({ x: 0, z: 0 }, [{ x: 0, z: 0 }], 7)).toBe(7);
    });
});

describe("openingZoom", () => {
    it("goes one step closer when that's enough", () => {
        expect(openingZoom([{ x: 0, z: 0 }, { x: 900, z: 0 }], 2.6)).toBe(3);
    });

    it("goes only as close as it takes", () => {
        const crowd = Array.from({ length: 7 }, (_, i) => ({ x: i * 5, z: 0 }));
        const zoom = openingZoom(crowd, 3) ?? 0;
        const splits = (at: number) => 15 > clusterRadius(at) * 2 ** (6 - at);
        expect(splits(zoom)).toBe(true);
        expect(splits(zoom - 1)).toBe(false);
    });

    it("knows when pins never come apart", () => {
        expect(openingZoom([{ x: 5, z: 5 }, { x: 5, z: 5 }], 7)).toBeNull();
        expect(openingZoom([{ x: 0, z: 0 }, { x: 900, z: 0 }], 12)).toBeNull();
    });
});

describe("flightZoom", () => {
    it("rises for a long flight only", () => {
        expect(flightZoom(100, 800, 7, 7)).toBeNull();
        expect(flightZoom(3200, 800, 7, 7)).toBe(4);
    });
});
