import React from "react";

import { isAimingAt, type ScreenPoint } from "@/components/features/map/lib/aim-cone.ts";

/** Resting on a button this long opens it, so passing over the bar doesn't. */
const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 300;
/** With a panel open, resting on the other button this long switches to it, so slipping onto it doesn't. */
const HOVER_SWITCH_MS = 100;
/** On the way down into the open panel, the other button waits this long after the mouse's last move. */
const AIMING_SWITCH_MS = 250;
/** The mouse's direction is only clear after a few pixels. */
const AIM_STEP_PX = 4;
/** How far into the panel the cone reaches. Closer by, it would be so wide that sideways counts as down. */
const AIM_DEPTH_PX = 60;

/**
 * Which panel the control bar is expanded to. A mouse can open one by resting on its button, and it
 * folds away when the mouse leaves. Crossing the other button on the way into the open panel doesn't
 * switch to it. A click or tap keeps it open until the map is used or Esc is pressed.
 */
export function useExpandingBar<Id extends string>() {
    const barRef = React.useRef<HTMLDivElement>(null);
    const timer = React.useRef<number | undefined>(undefined);
    const [{ openId, held }, setState] = React.useState<{ openId: Id | null; held: boolean }>({ openId: null, held: false });

    /** The other button, while the mouse is on it and might switch to it. */
    const candidate = React.useRef<Id | null>(null);
    const lastPoint = React.useRef<ScreenPoint | null>(null);
    const aiming = React.useRef(false);

    const cancel = () => {
        window.clearTimeout(timer.current);
        candidate.current = null;
    };
    const after = (ms: number, action: () => void) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(action, ms);
    };
    const close = () => {
        cancel();
        setState({ openId: null, held: false });
    };

    const switchAfter = (ms: number, id: Id) => {
        candidate.current = id;
        after(ms, () => {
            candidate.current = null;
            setState(({ held }) => ({ openId: id, held }));
        });
    };

    /** Whether someone is typing in the open panel, which passing over another button mustn't end. */
    const isTyping = () => {
        const focused = document.activeElement;
        return focused instanceof HTMLInputElement && !!barRef.current?.contains(focused);
    };

    /** Follows where the mouse is heading. */
    const track = (e: React.PointerEvent) => {
        const point = { x: e.clientX, y: e.clientY };
        const last = lastPoint.current;
        if (last && Math.hypot(point.x - last.x, point.y - last.y) < AIM_STEP_PX) return;
        lastPoint.current = point;
        const panel = barRef.current?.querySelector("[data-slot=map-control-panel]")?.getBoundingClientRect();
        aiming.current = !!last && !!panel && isAimingAt(last, point, { left: panel.left, right: panel.right, y: panel.top + AIM_DEPTH_PX });
    };

    React.useEffect(() => () => window.clearTimeout(timer.current), []);

    React.useEffect(() => {
        if (!openId) return;

        const onPointerDown = (e: PointerEvent) => {
            if (!barRef.current?.contains(e.target as Node)) close();
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            // Focus would be lost with the panel, so hand it back to the panel's button
            const panel = barRef.current?.querySelector("[data-slot=map-control-panel]");
            if (panel?.contains(document.activeElement)) {
                barRef.current?.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
            }
            // Only the panel: Esc also lets go of a followed player
            e.preventDefault();
            close();
        };

        // Capture: the map may stop these from bubbling
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [openId]);

    const barProps = {
        ref: barRef,
        onPointerLeave: (e: React.PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            cancel();
            lastPoint.current = null;
            after(HOVER_CLOSE_MS, () => setState((state) => (state.held ? state : { openId: null, held: false })));
        },
        onPointerEnter: cancel,
        onPointerMove: (e: React.PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            track(e);
            if (candidate.current && aiming.current) switchAfter(AIMING_SWITCH_MS, candidate.current);
        },
    };

    const triggerProps = (id: Id) => ({
        "aria-expanded": openId === id,
        onPointerEnter: (e: React.PointerEvent) => {
            if (e.pointerType !== "mouse" || openId === id || isTyping()) return;
            track(e);
            if (!openId) after(HOVER_OPEN_MS, () => setState(({ held }) => ({ openId: id, held })));
            else switchAfter(aiming.current ? AIMING_SWITCH_MS : HOVER_SWITCH_MS, id);
        },
        onPointerLeave: (e: React.PointerEvent) => {
            if (e.pointerType === "mouse") cancel();
        },
        onClick: () => {
            cancel();
            if (openId === id && held) close();
            else setState({ openId: id, held: true });
        },
    });

    /** Keeps the open panel open when the mouse leaves. */
    const hold = () => setState((state) => (state.held || !state.openId ? state : { ...state, held: true }));

    return { openId, held, hold, close, barProps, triggerProps };
}
