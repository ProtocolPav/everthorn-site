import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { drawRoad, PIXEL } from "./lib/draw-road";
import { planRoad, positionOnRoad, ROAD_COLUMNS } from "./lib/road-plan";
import { JumpLink } from "./jump-link";
import { ReaderHead } from "./reader-head";

interface RoadProps extends React.ComponentProps<"div"> {
    /** Called when the reader picks a chapter. */
    onJump?: () => void;
    /** Whether the reader's head is on the road. */
    hasReader?: boolean;
}

/**
 * The table of contents, as a road with a turn-off to every chapter. The reader walks down it as they
 * scroll, and the road gets built up to where they are.
 */
export function Road({ onJump, hasReader = true, className, ...props }: RoadProps) {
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
        if (readerRef.current) readerRef.current.style.translate = `${Math.round((x + 0.5) * PIXEL)}px ${Math.round((row + 0.5) * PIXEL)}px`;
        builtRef.current.style.clipPath = `inset(0 0 ${(centers.length - Math.round(row) - 1) * PIXEL}px 0)`;
    };
    const current = useReadingPosition(walk);
    const onBuilt = React.useEffectEvent(() => walk(position.current));

    React.useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const build = () => {
            const rows = Math.floor(list.offsetHeight / PIXEL);
            if (rows === 0 || !aheadRef.current || !builtRef.current) return;
            const stops = [...list.children].map((item) => {
                const { offsetTop, offsetHeight } = item as HTMLElement;
                return Math.floor((offsetTop + offsetHeight / 2) / PIXEL);
            });
            const { tiles, centers } = planRoad(rows, stops);
            road.current = { stops, centers };
            for (const canvas of [aheadRef.current, builtRef.current]) canvas.style.height = `${rows * PIXEL}px`;
            drawRoad(aheadRef.current, tiles, ROAD_COLUMNS, rows, false);
            drawRoad(builtRef.current, tiles, ROAD_COLUMNS, rows, true);
            onBuilt();
        };
        build();
        const observer = new ResizeObserver(build);
        observer.observe(list);
        return () => observer.disconnect();
    }, []);

    const canvasClass = "pointer-events-none absolute top-0 left-0 w-12 max-w-none [image-rendering:pixelated]";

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
                            className="ml-12 rounded-md px-2.5 py-1.5 text-[15px] leading-tight max-lg:flex max-lg:h-full max-lg:flex-1 max-lg:items-center max-lg:py-0 max-lg:text-base text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 aria-[current]:text-foreground"
                        >
                            {label}
                        </JumpLink>
                    </li>
                ))}
            </ol>
            {hasReader && (
                <div ref={readerRef} aria-hidden className="pointer-events-none absolute top-0 left-0">
                    <ReaderHead size={20} className="-translate-1/2" />
                </div>
            )}
        </div>
    );
}
