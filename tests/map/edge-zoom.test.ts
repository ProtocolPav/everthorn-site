import { describe, expect, it } from "vitest";

import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";
import {
    PX_PER_ZOOM_LEVEL,
    dragZoom,
    pullToNotch,
    reachedNotch,
    stretchPastEnds,
    touchIntent,
    zoomTier,
} from "@/components/features/map/lib/edge-zoom";

describe("touchIntent", () => {
    it("waits until the finger has really moved", () => {
        expect(touchIntent(0, 0)).toBe("undecided");
        expect(touchIntent(3, -4)).toBe("undecided");
    });

    it("zooms only for a drag that goes up or down", () => {
        expect(touchIntent(4, -20)).toBe("zoom");
        expect(touchIntent(-4, 20)).toBe("zoom");
        expect(touchIntent(-20, 6)).toBe("pan");
    });

    it("leaves a slanted pan to the map", () => {
        expect(touchIntent(-12, 12)).toBe("pan");
        expect(touchIntent(-12, 16)).toBe("pan");
    });
});

describe("dragZoom", () => {
    it("zooms in when dragging up and out when dragging down", () => {
        expect(dragZoom(6, -PX_PER_ZOOM_LEVEL)).toBe(7);
        expect(dragZoom(6, PX_PER_ZOOM_LEVEL * 2)).toBe(4);
        expect(dragZoom(6, -PX_PER_ZOOM_LEVEL / 2)).toBe(6.5);
    });

    it("goes on past the map's range", () => {
        expect(dragZoom(MAP_ZOOM.max, -PX_PER_ZOOM_LEVEL)).toBe(MAP_ZOOM.max + 1);
        expect(dragZoom(MAP_ZOOM.min, PX_PER_ZOOM_LEVEL)).toBe(MAP_ZOOM.min - 1);
    });
});

describe("pullToNotch", () => {
    it("keeps whole levels and the middle between them", () => {
        expect(pullToNotch(6)).toBe(6);
        expect(pullToNotch(6.5)).toBeCloseTo(6.5);
    });

    it("lingers near a level, on both sides", () => {
        expect(pullToNotch(6.2) - 6).toBeLessThan(0.2);
        expect(pullToNotch(6.2) - 6).toBeGreaterThan(0);
        expect(6 - pullToNotch(5.8)).toBeCloseTo(pullToNotch(6.2) - 6);
    });

    it("never turns back during a drag", () => {
        const zooms = Array.from({ length: 111 }, (_, i) => pullToNotch(1 + i / 10));
        expect(zooms).toEqual([...zooms].sort((a, b) => a - b));
    });
});

describe("stretchPastEnds", () => {
    it("leaves the map's own range alone", () => {
        expect(stretchPastEnds(7.3)).toBe(7.3);
        expect(stretchPastEnds(MAP_ZOOM.max)).toBe(MAP_ZOOM.max);
    });

    it("gives way less and less past the ends", () => {
        const near = stretchPastEnds(MAP_ZOOM.max + 1) - MAP_ZOOM.max;
        const far = stretchPastEnds(MAP_ZOOM.max + 100) - MAP_ZOOM.max;
        expect(near).toBeGreaterThan(0);
        expect(far).toBeGreaterThan(near);
        expect(far).toBeLessThan(1);
        expect(MAP_ZOOM.min - stretchPastEnds(MAP_ZOOM.min - 1)).toBeCloseTo(near);
    });
});

describe("reachedNotch", () => {
    it("changes when the next level is reached, either way", () => {
        expect(reachedNotch(6.8, 6)).toBe(6);
        expect(reachedNotch(6.9, 6)).toBe(7);
        expect(reachedNotch(5.2, 6)).toBe(6);
        expect(reachedNotch(5.1, 6)).toBe(5);
    });

    it("doesn't change again for a shaky finger", () => {
        expect(reachedNotch(6.8, 7)).toBe(7);
        expect(reachedNotch(7.1, 7)).toBe(7);
    });

    it("skips to where a fast drag ended up", () => {
        expect(reachedNotch(10.4, 6)).toBe(10);
        expect(reachedNotch(2.6, 6)).toBe(3);
    });
});

describe("zoomTier", () => {
    it("goes from sky to ground as you zoom in", () => {
        expect(zoomTier(MAP_ZOOM.min).id).toBe("phantom");
        expect(zoomTier(4).id).toBe("elytra");
        expect(zoomTier(MAP_ZOOM.default).id).toBe("parrot");
        expect(zoomTier(8.6).id).toBe("bee");
        expect(zoomTier(9.6).id).toBe("silverfish");
        expect(zoomTier(MAP_ZOOM.max).id).toBe("silverfish");
    });
});
