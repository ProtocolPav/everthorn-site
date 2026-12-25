import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { planRoad, positionOnRoad, ROAD_COLUMNS } from "./lib/road-plan";
import { JumpLink } from "./jump-link";
import { ReaderHead } from "./reader-head";

/** Screen pixels per pixel of the road. */
const PIXEL = 4;
/** Minecraft's dirt path and grass. */
const COLORS = {
    road: { light: "#aa9059", base: "#a08650", dark: "#94794a" },
    grass: { light: "#4f8f45", base: "#4f8f45", dark: "#3f7a3a" },
};
/** The road that's still ahead, readable on light and dark. */
const AHEAD_COLOR = "#808080";

function drawRoad(canvas: HTMLCanvasElement, tiles: ReturnType<typeof planRoad>["tiles"], rows: number, isBuilt: boolean) {
    canvas.width = ROAD_COLUMNS;
    canvas.height = rows;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    for (const { x, y, kind, tone } of tiles) {
        if (!isBuilt && kind === "grass") continue;
        ctx.fillStyle = isBuilt ? COLORS[kind][tone] : AHEAD_COLOR;
        ctx.fillRect(x, y, 1, 1);
    }
}

/**
 * The table of contents, as a road with a turn-off to every chapter. The reader walks down it as they
 * scroll, and the road gets built up to where they are.
 */
export function Road({ className, ...props }: React.ComponentProps<"nav">) {
    const listRef = React.useRef<HTMLOListElement>(null);
    const aheadRef = React.useRef<HTMLCanvasElement>(null);
    const builtRef = React.useRef<HTMLCanvasElement>(null);
    const readerRef = React.useRef<HTMLDivElement>(null);
    const road = React.useRef({ stops: [] as number[], centers: [] as number[] });
    const position = React.useRef(0);

    const walk = (to: number) => {
        position.current = to;
        const { stops, centers } = road.current;
        if (!readerRef.current || !builtRef.current || centers.length === 0) return;
        const row = positionOnRoad(to, stops, centers.length - 1);
        const above = Math.floor(row);
        const below = Math.min(above + 1, centers.length - 1);
        const x = centers[above] + (centers[below] - centers[above]) * (row - above);
        readerRef.current.style.translate = `${Math.round((x + 0.5) * PIXEL)}px ${Math.round((row + 0.5) * PIXEL)}px`;
        // Ends just behind the top of the head, on a whole pixel of the road, so no grass sticks out beside it
        builtRef.current.style.clipPath = `inset(0 0 ${(centers.length - Math.round(row) + 1) * PIXEL}px 0)`;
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
                return Math.round((offsetTop + offsetHeight / 2) / PIXEL) - 1;
            });
            const { tiles, centers } = planRoad(rows, stops);
            road.current = { stops, centers };
            for (const canvas of [aheadRef.current, builtRef.current]) canvas.style.height = `${rows * PIXEL}px`;
            drawRoad(aheadRef.current, tiles, rows, false);
            drawRoad(builtRef.current, tiles, rows, true);
            onBuilt();
        };
        build();
        const observer = new ResizeObserver(build);
        observer.observe(list);
        return () => observer.disconnect();
    }, []);

    const canvasClass = "pointer-events-none absolute top-0 left-0 w-15 max-w-none [image-rendering:pixelated]";

    return (
        <nav aria-label="Chapters" data-slot="road" className={cn("relative", className)} {...props}>
            <canvas ref={aheadRef} aria-hidden className={cn(canvasClass, "opacity-20")} />
            <canvas ref={builtRef} aria-hidden className={canvasClass} />
            {/* Room at the end, so the road leads on past the last chapter */}
            <ol ref={listRef} className="relative flex h-[clamp(19rem,calc(100dvh-11rem),33rem)] flex-col pb-10">
                {CHAPTERS.map(({ id, label }) => (
                    <li key={id} className="flex flex-1 items-center">
                        <JumpLink
                            to={id}
                            aria-current={id === current ? "location" : undefined}
                            className="ml-15 rounded-md px-2.5 py-1.5 text-[15px] leading-tight text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 aria-[current]:text-foreground"
                        >
                            {label}
                        </JumpLink>
                    </li>
                ))}
            </ol>
            <div ref={readerRef} aria-hidden className="pointer-events-none absolute top-0 left-0">
                <ReaderHead className="-translate-1/2" />
            </div>
        </nav>
    );
}
