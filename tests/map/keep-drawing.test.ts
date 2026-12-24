import type { FrameState } from "ol/Map";
import type Layer from "ol/layer/Layer";
import { describe, expect, it, vi } from "vitest";

import { keepDrawing } from "@/components/features/map/core/keep-drawing.ts";

const frame = (x = 0) =>
    ({ viewState: { center: [x, 0], resolution: 1, rotation: 0 }, size: [100, 100], pixelRatio: 1, viewHints: [0, 0] }) as unknown as FrameState;

function setUp() {
    const state = { revision: 1, opacity: 1, version: 0, renderer: { renderComplete: true } };
    const draw = vi.fn(() => ({}) as HTMLElement);
    const layer = {
        render: draw,
        getRevision: () => state.revision,
        getOpacity: () => state.opacity,
        getSource: () => null,
        getRenderer: () => state.renderer,
    } as unknown as Layer;
    const stop = keepDrawing(layer, () => state.version);
    return { state, draw, layer, stop };
}

describe("keepDrawing", () => {
    it("keeps the drawing while nothing about the layer changes", () => {
        const { draw, layer } = setUp();
        const first = layer.render(frame(), null as never);
        expect(layer.render(frame(), null as never)).toBe(first);
        expect(draw).toHaveBeenCalledTimes(1);
    });

    it("draws again when the map moves, or the layer, its opacity or the light changes", () => {
        const { state, draw, layer } = setUp();
        layer.render(frame(), null as never);
        layer.render(frame(5), null as never);
        state.revision++;
        layer.render(frame(5), null as never);
        state.opacity = 0.5;
        layer.render(frame(5), null as never);
        state.version++;
        layer.render(frame(5), null as never);
        expect(draw).toHaveBeenCalledTimes(5);
    });

    it("keeps drawing while tiles are still loading", () => {
        const { state, draw, layer } = setUp();
        state.renderer.renderComplete = false;
        layer.render(frame(), null as never);
        layer.render(frame(), null as never);
        expect(draw).toHaveBeenCalledTimes(2);
    });

    it("doesn't share its canvas, or the layers above would be drawn over themselves", () => {
        const { layer } = setUp();
        expect(layer.render(frame(), null as never)?.className).not.toBe("ol-layer");
        expect(layer.render(frame(), null as never)?.className).toBeTruthy();
    });

    it("can be stopped", () => {
        const { draw, layer, stop } = setUp();
        stop();
        layer.render(frame(), null as never);
        layer.render(frame(), null as never);
        expect(draw).toHaveBeenCalledTimes(2);
    });
});
