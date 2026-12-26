import React from "react";
import { type AnimationPlaybackControls, animate, useMotionValue } from "motion/react";
import { useOL } from "rlayers";

import {
    clampZoom,
    dragZoom,
    pullToNotch,
    stretchPastEnds,
    touchIntent,
} from "@/components/features/map/lib/edge-zoom.ts";
import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";

export type EdgeSide = "left" | "right";

/** A drag that zooms, or has just done so. */
interface EdgeDrag {
    side: EdgeSide;
    phase: "zooming" | "settling";
    /** Where it began, from the top of the map, and the zoom it began with. */
    y: number;
    zoom: number;
}

/** A finger on the edge. While it's resting there, it may still be meant for the map. */
type EdgeTouch = EdgeDrag | { side: EdgeSide; phase: "resting" };

const SETTLE_MS = 200;
/** How long the rail stays up after the finger lifts. */
const LINGER_MS = 650;
const SETTLE_SPRING = { type: "spring", stiffness: 520, damping: 26 } as const;

function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Repeats a touch on an element below, as if nothing were in between. */
function passOn(event: PointerEvent, below: Element) {
    below.dispatchEvent(new PointerEvent(event.type, event));
}

/**
 * Zooms the map with a drag up or down along the edge of the screen, like Snapchat's camera. Anything
 * else that starts there (a tap, a pan, a pinch) goes on to the map below.
 */
export function useEdgeZoom() {
    const { map } = useOL();
    const [touch, setTouch] = React.useState<EdgeTouch | null>(null);

    /** The zoom to show. Goes a little past the map's range when it's pulled there. */
    const level = useMotionValue<number>(MAP_ZOOM.default);
    /** The shown zoom moves by itself now, instead of following the map. */
    const isLoose = React.useRef(false);
    const settling = React.useRef<AnimationPlaybackControls | null>(null);
    const gesture = React.useRef<AbortController | null>(null);
    const lingerTimer = React.useRef<number | undefined>(undefined);

    const currentZoom = React.useCallback(() => map.getView().getZoom() ?? MAP_ZOOM.default, [map]);

    React.useEffect(() => {
        const view = map.getView();
        const follow = () => {
            if (!isLoose.current) level.set(currentZoom());
        };
        follow();
        view.on("change:resolution", follow);
        return () => view.un("change:resolution", follow);
    }, [map, level, currentZoom]);

    React.useEffect(
        () => () => {
            gesture.current?.abort();
            settling.current?.stop();
            window.clearTimeout(lingerTimer.current);
        },
        [],
    );

    function settle() {
        // On a whole zoom level the pixel-art tiles stay crisp
        const zoom = Math.round(currentZoom());
        const isCalm = prefersReducedMotion();
        map.getView().animate({ zoom, duration: isCalm ? 0 : SETTLE_MS });
        settling.current = animate(level, zoom, {
            ...(isCalm ? { duration: 0 } : SETTLE_SPRING),
            onComplete: () => {
                isLoose.current = false;
                level.set(currentZoom());
            },
        });
        setTouch((last) => (last && last.phase !== "resting" ? { ...last, phase: "settling" } : last));
        lingerTimer.current = window.setTimeout(() => setTouch(null), LINGER_MS);
    }

    /** Follows a finger that landed on the edge. */
    function press(side: EdgeSide, event: React.PointerEvent<HTMLElement>) {
        if (gesture.current) return;
        const down = event.nativeEvent;
        const surface = event.currentTarget;
        const view = map.getView();
        const viewport = map.getViewport();
        if (!viewport) return;
        window.clearTimeout(lingerTimer.current);

        const ending = new AbortController();
        const { signal } = ending;
        gesture.current = ending;
        let use: "undecided" | "zoom" | "map" = "undecided";
        let below: Element = viewport;
        let startY = 0;
        let startLevel = 0;

        const startZoom = (y: number) => {
            use = "zoom";
            settling.current?.stop();
            view.cancelAnimations();
            view.beginInteraction();
            isLoose.current = true;
            startY = y;
            startLevel = currentZoom();
            level.set(startLevel);
            setTouch({ side, phase: "zooming", y: y - viewport.getBoundingClientRect().top, zoom: startLevel });
        };

        const giveToMap = () => {
            use = "map";
            below = document.elementsFromPoint(down.clientX, down.clientY).find((element) => viewport.contains(element)) ?? viewport;
            setTouch(null);
            passOn(down, below);
        };

        const move = (e: PointerEvent) => {
            if (e.pointerId !== down.pointerId) return;
            if (use === "undecided") {
                const intent = touchIntent(e.clientX - down.clientX, e.clientY - down.clientY);
                if (intent === "zoom") startZoom(e.clientY);
                if (intent === "pan") giveToMap();
            }
            if (use === "map") {
                // The map hears the repeated one instead, or it would move twice
                e.stopPropagation();
                passOn(e, below);
            }
            if (use !== "zoom") return;

            const zoom = dragZoom(startLevel, e.clientY - startY);
            view.setZoom(pullToNotch(clampZoom(zoom)));
            level.set(stretchPastEnds(zoom));
        };

        const lift = (e: PointerEvent) => {
            if (e.pointerId !== down.pointerId) return;
            const isTap = use === "undecided" && e.type === "pointerup";
            if (isTap) giveToMap();
            if (use === "map") {
                e.stopPropagation();
                passOn(e, below);
                // Buttons in a popup need a real click, the map makes its own
                if (isTap && below instanceof HTMLElement) below.click();
            }
            finish();
        };

        const finish = () => {
            ending.abort();
            if (use === "zoom") settle();
            else setTouch(null);
        };

        const otherDown = (e: PointerEvent) => {
            if (e.pointerId === down.pointerId) return;
            // The first finger of a new touch, so this one is gone and its lift got lost. Without this the
            // rail stays up and the edge ignores every touch after it
            if (e.isPrimary && e.pointerType === down.pointerType) {
                if (use === "map") passOn(new PointerEvent("pointercancel", down), below);
                finish();
                return;
            }
            // A second finger means a pinch, so the map needs this one too
            if (use === "undecided") giveToMap();
        };

        signal.addEventListener("abort", () => {
            gesture.current = null;
            if (use === "zoom") view.endInteraction(0);
        });
        surface.addEventListener("pointermove", move, { signal });
        surface.addEventListener("pointerup", lift, { signal });
        surface.addEventListener("pointercancel", lift, { signal });
        window.addEventListener("pointerdown", otherDown, { signal, capture: true });
        // A finger stays with the element it landed on, a mouse doesn't
        if (down.pointerType !== "touch") surface.setPointerCapture(down.pointerId);

        if (down.isPrimary) setTouch({ side, phase: "resting" });
        else giveToMap();
    }

    /** One zoom level at a time, for the keyboard and screen readers. */
    function step(levels: number) {
        settling.current?.stop();
        isLoose.current = false;
        map.getView().cancelAnimations();
        map.getView().animate({ zoom: clampZoom(Math.round(currentZoom()) + levels), duration: prefersReducedMotion() ? 0 : SETTLE_MS });
    }

    return { level, touch, press, step };
}
