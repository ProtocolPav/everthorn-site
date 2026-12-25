import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { drawRoad } from "./lib/draw-road";
import { planRoad, positionOnRoad, THIN_ROAD, WIDE_ROAD } from "./lib/road-plan";
import { JumpLink } from "./jump-link";
import { ReaderHead } from "./reader-head";

interface RoadProps extends React.ComponentProps<"div"> {
    /** Called when the reader picks a chapter. */
    onJump?: () => void;
    /** A thinner road without the reader's head, for the list on phones. */
    isThin?: boolean;
}

/**
 * The table of contents, as a road with a turn-off to every chapter. The reader walks down it as they
 * scroll, and the road gets built up to where they are.
 */
export function Road({ onJump, isThin = false, className, ...props }: RoadProps) {
    const shape = isThin ? THIN_ROAD : WIDE_ROAD;
    const listRef = React.useRef<HTMLOListElement>(null);
    const aheadRef = React.useRef<HTMLCanvasElement>(null);
    const builtRef = React.useRef<HTMLCanvasElement>(null);
    const readerRef = React.useRef<HTMLDivElement>(null);
    const road = React.useRef({ stops: [] as number[], centers: [] as number[] });
    const position = React.useRef(0);

    const walk = (to: number) => {
        position.current = to;
        const { stops, centers } = road.current;
        if (!builtRef.current || centers.length === 0) return;
        const row = positionOnRoad(to, stops, centers.length - 1);
        const above = Math.floor(row);
        const below = Math.min(above + 1, centers.length - 1);
        const x = centers[above] + (centers[below] - centers[above]) * (row - above);
        if (readerRef.current) readerRef.current.style.translate = `${Math.round((x + 0.5) * shape.pixel)}px ${Math.round((row + 0.5) * shape.pixel)}px`;
        // Under the head it ends at the top, so no grass sticks out beside it
        const builtRows = Math.round(row) + (isThin ? 1 : -1);
        builtRef.current.style.clipPath = `inset(0 0 ${(centers.length - builtRows) * shape.pixel}px 0)`;
    };
    const current = useReadingPosition(walk);
    const onBuilt = React.useEffectEvent(() => walk(position.current));

    React.useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const build = () => {
            const rows = Math.floor(list.offsetHeight / shape.pixel);
            if (rows === 0 || !aheadRef.current || !builtRef.current) return;
            const stops = [...list.children].map((item) => {
                const { offsetTop, offsetHeight } = item as HTMLElement;
                return Math.round((offsetTop + offsetHeight / 2) / shape.pixel - shape.turnOff / 2);
            });
            const { tiles, centers } = planRoad(rows, stops, shape);
            road.current = { stops, centers };
            for (const canvas of [aheadRef.current, builtRef.current]) {
                canvas.style.width = `${shape.columns * shape.pixel}px`;
                canvas.style.height = `${rows * shape.pixel}px`;
            }
            drawRoad(aheadRef.current, tiles, shape.columns, rows, false);
            drawRoad(builtRef.current, tiles, shape.columns, rows, true);
            onBuilt();
        };
        build();
        const observer = new ResizeObserver(build);
        observer.observe(list);
        return () => observer.disconnect();
    }, [shape]);

    const canvasClass = "pointer-events-none absolute top-0 left-0 max-w-none [image-rendering:pixelated]";

    return (
        <div data-slot="road" className={cn("relative", className)} {...props}>
            <canvas ref={aheadRef} aria-hidden className={cn(canvasClass, "opacity-20")} />
            <canvas ref={builtRef} aria-hidden className={canvasClass} />
            {/* Room at the end, so the road leads on past the last chapter */}
            <ol ref={listRef} className="relative flex h-(--road-height) flex-col pb-10">
                {CHAPTERS.map(({ id, label }) => (
                    <li key={id} className="flex min-h-0 flex-1 items-center">
                        <JumpLink
                            to={id}
                            onClick={onJump}
                            aria-current={id === current ? "location" : undefined}
                            className="ml-14 rounded-md px-2.5 py-1.5 text-[15px] leading-tight max-lg:ml-12 max-lg:flex max-lg:h-full max-lg:flex-1 max-lg:items-center max-lg:py-0 max-lg:text-base text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 aria-[current]:text-foreground"
                        >
                            {label}
                        </JumpLink>
                    </li>
                ))}
            </ol>
            {!isThin && (
                <div ref={readerRef} aria-hidden className="pointer-events-none absolute top-0 left-0">
                    <ReaderHead className="-translate-1/2" />
                </div>
            )}
        </div>
    );
}
