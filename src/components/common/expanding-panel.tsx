import React from "react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

interface ExpandingPanelProps<Id extends string> {
    /** For the `aria-controls` of the buttons that open it. */
    id: string;
    openId: Id | null;
    /** The panels from left to right, so one slides in from the side its button is on. Without it, they drop in. */
    order?: readonly Id[];
    /** Room to leave under the open panel, in px. */
    gap?: number;
    className?: string;
    children: (panel: Id) => React.ReactNode;
}

/**
 * The part of a bar that grows downwards to show a panel; `useExpandingBar` says which. Grows to its
 * content's height, and keeps showing the last panel while it folds away.
 */
export function ExpandingPanel<Id extends string>({ id, openId, order, gap = 0, className, children }: ExpandingPanelProps<Id>) {
    const reducedMotion = useReducedMotion();
    const [{ shownId, cameFrom }, setShown] = React.useState<{ shownId: Id | null; cameFrom: Id | null }>({ shownId: openId, cameFrom: null });
    const [height, setHeight] = React.useState(0);
    if (openId && openId !== shownId) setShown({ shownId: openId, cameFrom: shownId });

    const measure = React.useCallback((content: HTMLDivElement | null) => {
        if (!content) return;
        const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
        observer.observe(content);
        return () => observer.disconnect();
    }, []);

    const slidesIn =
        !order || !cameFrom || !shownId
            ? "slide-in-from-top-2"
            : order.indexOf(shownId) > order.indexOf(cameFrom)
              ? "slide-in-from-right-9"
              : "slide-in-from-left-9";

    return (
        <motion.div
            id={id}
            data-slot="expanding-panel"
            inert={!openId}
            // As round as what's inside, so the growing edge never cuts it off square
            className={cn("overflow-hidden rounded-lg", className)}
            initial={false}
            animate={{ height: openId ? height : 0, marginBottom: openId ? gap : 0 }}
            transition={
                // Opening eases out softly. Closing must not: a slow finish leaves a strip of the panel hanging out
                openId ? { duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] } : { duration: reducedMotion ? 0 : 0.16, ease: "easeIn" }
            }
            onAnimationComplete={() => {
                if (!openId) setShown({ shownId: null, cameFrom: null });
            }}
        >
            {shownId && (
                <div
                    ref={measure}
                    className={cn(
                        "max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain transition-opacity duration-100",
                        !openId && "opacity-0",
                    )}
                >
                    <div key={shownId} className={cn("animate-in fade-in-0 duration-200 motion-reduce:animate-none", slidesIn)}>
                        {children(shownId)}
                    </div>
                </div>
            )}
        </motion.div>
    );
}
