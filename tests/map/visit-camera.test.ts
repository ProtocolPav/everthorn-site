import { describe, expect, it } from "vitest";

import { clusterRadius } from "@/components/features/map/lib/cluster-radius";
import { arrivalZoom, flightZoom } from "@/components/features/map/lib/visit-camera";

describe("arrivalZoom", () => {
    it("comes close enough, and otherwise keeps the zoom", () => {
        expect(arrivalZoom({ x: 0, z: 0 }, [], 2)).toBe(7);
        expect(arrivalZoom({ x: 0, z: 0 }, [], 8.4)).toBe(8.4);
        expect(arrivalZoom({ x: 0, z: 0 }, [], 12)).toBe(9);
    });

    it("goes closer until the pin leaves its group", () => {
        const zoom = arrivalZoom({ x: 0, z: 0 }, [{ x: 4, z: 1 }, { x: 900, z: 0 }], 7);
        expect(zoom).toBeGreaterThan(7);
        expect(4).toBeGreaterThan(clusterRadius(zoom) * 2 ** (6 - zoom));
    });

    it("doesn't go closer when that never happens", () => {
        expect(arrivalZoom({ x: 0, z: 0 }, [{ x: 0, z: 0 }], 7)).toBe(7);
    });
});

describe("flightZoom", () => {
    it("rises for a long flight only", () => {
        expect(flightZoom(100, 800, 7, 7)).toBeNull();
        expect(flightZoom(3200, 800, 7, 7)).toBe(4);
    });
});
