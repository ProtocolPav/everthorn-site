import React from "react";

/** Resting on a button this long opens it, so passing over the bar doesn't. */
const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 300;

/**
 * Which panel the control bar is expanded to. A mouse can open one by resting on its button, and it
 * folds away when the mouse leaves; a click or tap keeps it open until the map is used or Esc is pressed.
 */
export function useExpandingBar<Id extends string>() {
    const barRef = React.useRef<HTMLDivElement>(null);
    const timer = React.useRef<number | undefined>(undefined);
    const [{ openId, held }, setState] = React.useState<{ openId: Id | null; held: boolean }>({ openId: null, held: false });

    const cancel = () => window.clearTimeout(timer.current);
    const after = (ms: number, action: () => void) => {
        cancel();
        timer.current = window.setTimeout(action, ms);
    };
    const close = () => {
        cancel();
        setState({ openId: null, held: false });
    };

    React.useEffect(() => cancel, []);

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
            after(HOVER_CLOSE_MS, () => setState((state) => (state.held ? state : { openId: null, held: false })));
        },
        onPointerEnter: cancel,
    };

    const triggerProps = (id: Id) => ({
        "aria-expanded": openId === id,
        onPointerEnter: (e: React.PointerEvent) => {
            if (e.pointerType !== "mouse" || openId === id) return;
            // Once the bar is open, moving to the other button switches right away
            after(openId ? 0 : HOVER_OPEN_MS, () => setState(({ held }) => ({ openId: id, held })));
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

    return { openId, barProps, triggerProps };
}
