import React from "react";
import type { RLayerVector } from "rlayers";
import type RenderEvent from "ol/render/Event";
import { fromUserCoordinate } from "ol/proj";
import { apply as applyTransform } from "ol/transform";

import { useStage } from "@/components/features/map/core/pin-stage-context.tsx";
import type { LandLook } from "@/components/features/map/lib/land-styles.ts";
import { ensureMapFonts } from "@/components/features/map/lib/styles.tsx";

const DRAW_MS = 1100;
const FADE_MS = 200;
/** How visible it stays while another kind is being pointed at. */
const STEPPED_BACK = 0.35;

/** Draws a layer of land in when it's shown, and fades it away when it's hidden. `kind` is its toggle's id. */
export function useLandLook(kind: string, visible: boolean) {
    const ref = React.useRef<RLayerVector>(null);
    const [look] = React.useState<LandLook>(() => ({ drawn: 0, pointedOut: false }));
    const { pointedOut } = useStage();
    const isPointedOut = pointedOut === kind;
    const opacity = !visible ? 0 : pointedOut && !isPointedOut ? STEPPED_BACK : 1;

    React.useEffect(() => {
        let frame = 0;
        look.redraw = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => ref.current?.ol.changed());
        };
        return () => {
            cancelAnimationFrame(frame);
            look.redraw = undefined;
        };
    }, [look]);

    React.useEffect(() => {
        void ensureMapFonts().then(() => ref.current?.ol.changed());
    }, []);

    React.useEffect(() => {
        const layer = ref.current?.ol;
        const findPlace = ({ frameState }: RenderEvent) => {
            if (!frameState) return;
            const { coordinateToPixelTransform: transform, pixelRatio, viewState } = frameState;
            // The view counts Z the other way
            look.toCanvas = (spot) => applyTransform(transform, [...fromUserCoordinate(spot, viewState.projection)]).map((pixel) => pixel * pixelRatio);
        };
        layer?.on("prerender", findPlace);
        return () => layer?.un("prerender", findPlace);
    }, [look]);

    React.useEffect(() => {
        look.pointedOut = isPointedOut;
        ref.current?.ol.changed();
    }, [look, isPointedOut]);

    React.useEffect(() => {
        const layer = ref.current?.ol;
        if (!layer) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const from = layer.getVisible() ? layer.getOpacity() : 0;
        if (from === 0) look.drawn = reducedMotion ? 1 : 0;
        const drawnFrom = look.drawn;
        if (opacity > 0) layer.setVisible(true);

        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const elapsed = Math.max(0, now - start);
            const faded = Math.min(1, elapsed / FADE_MS);
            layer.setOpacity(from + (opacity - from) * faded);
            if (visible && look.drawn < 1) {
                const share = Math.min(1, elapsed / DRAW_MS);
                look.drawn = drawnFrom + (1 - drawnFrom) * (1 - (1 - share) ** 3);
                layer.changed();
            }
            if (faded < 1 || (visible && look.drawn < 1)) frame = requestAnimationFrame(step);
            else if (!visible) layer.setVisible(false);
        });
        return () => cancelAnimationFrame(frame);
    }, [look, visible, opacity]);

    return { ref, look };
}
