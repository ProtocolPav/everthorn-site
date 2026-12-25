import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { drawRoad } from "./lib/draw-road";
import { planTrail } from "./lib/road-plan";

/** Screen pixels per pixel of the road. */
const PIXEL = 3;

/** The road as one thin line, for the bar on phones: it gets built from left to right while the reader scrolls. */
export function Trail({ className, ...props }: React.ComponentProps<"div">) {
    const boxRef = React.useRef<HTMLDivElement>(null);
    const aheadRef = React.useRef<HTMLCanvasElement>(null);
    const builtRef = React.useRef<HTMLCanvasElement>(null);

    useReadingPosition((position) => {
        if (builtRef.current) builtRef.current.style.clipPath = `inset(0 ${100 - (position / CHAPTERS.length) * 100}% 0 0)`;
    });

    React.useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const observer = new ResizeObserver(() => {
            const columns = Math.ceil(box.offsetWidth / PIXEL);
            if (columns === 0 || !aheadRef.current || !builtRef.current) return;
            const tiles = planTrail(columns);
            for (const canvas of [aheadRef.current, builtRef.current]) canvas.style.width = `${columns * PIXEL}px`;
            drawRoad(aheadRef.current, tiles, columns, 1, false);
            drawRoad(builtRef.current, tiles, columns, 1, true);
        });
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    const canvasClass = "absolute top-0 left-0 h-full max-w-none [image-rendering:pixelated]";

    return (
        <div ref={boxRef} aria-hidden data-slot="trail" className={cn("pointer-events-none h-0.75", className)} {...props}>
            <canvas ref={aheadRef} className={cn(canvasClass, "opacity-20")} />
            <canvas ref={builtRef} className={canvasClass} />
        </div>
    );
}
