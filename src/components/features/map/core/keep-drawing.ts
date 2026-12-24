import type { FrameState } from "ol/Map";
import type Layer from "ol/layer/Layer";

/** Everything the drawing depends on. It stays the same for as long as this does. */
function stateOf(layer: Layer, { viewState, size, pixelRatio, viewHints }: FrameState, version: number) {
    // While the map moves, shapes are drawn a little rougher, so they are drawn again once it rests
    const isMoving = viewHints.some((hint) => hint > 0);
    const { center, resolution, rotation } = viewState;
    return [...center, resolution, rotation, ...size, pixelRatio, isMoving, layer.getOpacity(), layer.getRevision(), layer.getSource()?.getRevision(), version].join();
}

/**
 * OpenLayers draws every layer again whenever anything on the map changes, so also the whole ground for each step of
 * a player. This keeps a layer's drawing until the map moves or the layer itself changes.
 *
 * Only for the lowest layer. Those above get a canvas of their own: on a shared one they'd be drawn over their old selves.
 * `version` counts changes that OpenLayers doesn't know about.
 */
export function keepDrawing(layer: Layer, version: () => number = () => 0): () => void {
    const render = layer.render;
    let drawn: { state: string; element: HTMLElement } | null = null;
    layer.render = (frameState, target) => {
        const state = frameState && stateOf(layer, frameState, version());
        if (drawn && drawn.state === state) return drawn.element;
        const element = render.call(layer, frameState, target);
        // Layers only share a canvas when this is the same
        if (element) element.className = "kept-layer";
        // Tiles that are still loading or fading in need the next frame too
        const renderer = layer.getRenderer() as { renderComplete?: boolean } | null;
        drawn = state && element && renderer?.renderComplete !== false ? { state, element } : null;
        return element;
    };
    return () => {
        layer.render = render;
    };
}
