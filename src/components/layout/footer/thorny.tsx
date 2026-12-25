import * as React from "react";
import { useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";
import { createThorny, getThornyPose, moveThorny, STILL_POSE } from "./thorny-moves";
import { drawThorny, THORNY_SIZE } from "./thorny-sprite";

/** Twenty frames a second. More makes the movement float, and it stops looking like pixel art. */
const FRAME_MS = 48;

interface ThornyProps extends Omit<React.ComponentProps<"canvas">, "width" | "height"> {
    /** For members: Thorny is hungry until someone reaches for them or the button. Otherwise they are always happy. */
    canBeHungry: boolean;
    isReaching: boolean;
}

/** Everthorn's mascot, in pixel art. They catch a cup, chew it, and hop with joy. */
export function Thorny({ canBeHungry, isReaching, className, ...props }: ThornyProps) {
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const isStill = useReducedMotion() ?? false;
    const getInput = React.useEffectEvent(() => ({ canBeHungry, isReaching }));

    React.useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        if (isStill) {
            drawThorny(ctx, STILL_POSE);
            return;
        }

        const thorny = createThorny();
        const isTouch = window.matchMedia("(hover: none)").matches;
        let lastDraw = performance.now();
        let frame = 0;
        const onFrame = (now: number) => {
            const elapsed = now - lastDraw;
            if (elapsed >= FRAME_MS) {
                lastDraw = now;
                moveThorny(thorny, { now, elapsed: Math.min(90, elapsed), isTouch, ...getInput() });
                drawThorny(ctx, getThornyPose(thorny, now));
            }
            frame = requestAnimationFrame(onFrame);
        };
        // Rests while out of sight
        const observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            if (entry.isIntersecting) frame = requestAnimationFrame(onFrame);
        });
        observer.observe(canvas);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [isStill]);

    return (
        <canvas
            ref={canvasRef}
            {...THORNY_SIZE}
            role="img"
            aria-label="Thorny, a round green creature covered in thorns, with a huge toothy grin"
            data-slot="thorny"
            className={cn("[image-rendering:pixelated]", className)}
            {...props}
        />
    );
}
