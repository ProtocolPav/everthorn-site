import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { drawRoad, PIXEL } from "./lib/draw-road";
import { planTrail, TRAIL_ROWS } from "./lib/road-plan";
import { ReaderHead } from "./reader-head";

/** Half the reader's head and a little room, in pixels of the road, so it never leaves the picture. */
const HEAD_ROOM = 5;

/** The road on one line, for the bar on phones: the reader walks from left to right, past a turn-off for every chapter. */
export function Trail({ className, ...props }: React.ComponentProps<"div">) {
    const boxRef = React.useRef<HTMLDivElement>(null);
    const aheadRef = React.useRef<HTMLCanvasElement>(null);
    const builtRef = React.useRef<HTMLCanvasElement>(null);
    const readerRef = React.useRef<HTMLDivElement>(null);
    const columns = React.useRef(0);
    const position = React.useRef(0);

    /** Where a reading position is on the road, in its pixels. */
    const columnAt = (at: number) => Math.round(HEAD_ROOM + (columns.current - 2 * HEAD_ROOM) * (at / CHAPTERS.length));
    const walk = (to: number) => {
        position.current = to;
        if (!readerRef.current || !builtRef.current || columns.current === 0) return;
        const column = columnAt(to);
        readerRef.current.style.translate = `${column * PIXEL}px 0`;
        builtRef.current.style.clipPath = `inset(0 ${(columns.current - column) * PIXEL}px 0 0)`;
    };
    useReadingPosition(walk);
    const onResize = React.useEffectEvent((width: number) => {
        columns.current = Math.ceil(width / PIXEL);
        if (columns.current === 0 || !aheadRef.current || !builtRef.current) return;
        const tiles = planTrail(columns.current, CHAPTERS.map((_, index) => columnAt(index)));
        for (const canvas of [aheadRef.current, builtRef.current]) canvas.style.width = `${columns.current * PIXEL}px`;
        drawRoad(aheadRef.current, tiles, columns.current, TRAIL_ROWS, false);
        drawRoad(builtRef.current, tiles, columns.current, TRAIL_ROWS, true);
        walk(position.current);
    });

    React.useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const observer = new ResizeObserver(() => onResize(box.offsetWidth));
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    const canvasClass = "absolute bottom-0 left-0 h-5 max-w-none [image-rendering:pixelated]";

    return (
        <div ref={boxRef} aria-hidden data-slot="trail" className={cn("pointer-events-none", className)} {...props}>
            <canvas ref={aheadRef} className={cn(canvasClass, "opacity-20")} />
            <canvas ref={builtRef} className={canvasClass} />
            <div ref={readerRef} className="absolute bottom-0.5 left-0">
                <ReaderHead size={20} className="-translate-x-1/2" />
            </div>
        </div>
    );
}
