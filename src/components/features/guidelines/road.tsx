import * as React from "react";

import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { type Block, LAND_WIDTH, planRoad, positionOnRoad, ROAD_WIDTH } from "./lib/road-plan";
import { JumpLink } from "./jump-link";
import { ReaderHead } from "./reader-head";

/** The size of a block on screen: one screen pixel per pixel of its texture. */
const BLOCK = 16;
/** How much of the dirt below the land's edge can be seen. */
const DEPTH = 7;
/** The game's textures, side by side: a dirt path and grass from above, the side of a grass block, and plants. */
const TEXTURES = "/guidelines/road.png";
const TEXTURE = { road: 0, grass: 1, side: 2, poppy: 3, dandelion: 4, tallGrass: 5 };

function clear(canvas: HTMLCanvasElement, rows: number) {
    canvas.width = LAND_WIDTH * BLOCK;
    canvas.height = rows * BLOCK + DEPTH;
    return canvas.getContext("2d");
}

/** Grass everywhere, also where the road will be, with the dirt below it wherever the land ends. */
function drawLand(canvas: HTMLCanvasElement, textures: HTMLImageElement, blocks: Block[], rows: number) {
    const ctx = clear(canvas, rows);
    if (!ctx) return;
    const draw = (texture: number, { x, y }: Block, height = BLOCK) =>
        ctx.drawImage(textures, texture * BLOCK, 0, BLOCK, height, x * BLOCK, y * BLOCK, BLOCK, height);

    for (const block of blocks) draw(TEXTURE.side, { ...block, y: block.y + 1 }, DEPTH);
    for (const block of blocks) draw(TEXTURE.grass, block);
    for (const block of blocks) {
        if (block.plant) draw(block.plant === "grass" ? TEXTURE.tallGrass : TEXTURE[block.plant], block);
    }
}

/** The road alone. A path is a little lower than the grass, so its banks cast a shadow. */
function drawPath(canvas: HTMLCanvasElement, textures: HTMLImageElement, blocks: Block[], rows: number) {
    const ctx = clear(canvas, rows);
    if (!ctx) return;
    const kinds = new Map(blocks.map(({ x, y, kind }) => [`${x},${y}`, kind]));
    const isBank = (x: number, y: number) => kinds.get(`${x},${y}`) === "grass";

    for (const { x, y, kind } of blocks) {
        if (kind !== "road") continue;
        const [left, top] = [x * BLOCK, y * BLOCK];
        ctx.drawImage(textures, TEXTURE.road * BLOCK, 0, BLOCK, BLOCK, left, top, BLOCK, BLOCK);
        ctx.fillStyle = "rgb(40 28 8 / 0.45)";
        if (isBank(x, y - 1)) ctx.fillRect(left, top, BLOCK, 2);
        if (isBank(x - 1, y)) ctx.fillRect(left, top, 1, BLOCK);
        if (isBank(x + 1, y)) ctx.fillRect(left + BLOCK - 1, top, 1, BLOCK);
    }
}

/**
 * The table of contents, as a road seen from above, with a turn-off to every chapter. It starts as
 * grass: the reader walks down it as they scroll, and digs the path block by block.
 */
export function Road({ className, ...props }: React.ComponentProps<"nav">) {
    const listRef = React.useRef<HTMLOListElement>(null);
    const landRef = React.useRef<HTMLCanvasElement>(null);
    const pathRef = React.useRef<HTMLCanvasElement>(null);
    const readerRef = React.useRef<HTMLDivElement>(null);
    const road = React.useRef({ stops: [] as number[], lefts: [] as number[], top: 0 });
    const position = React.useRef(0);

    const walk = (to: number) => {
        position.current = to;
        const { stops, lefts, top } = road.current;
        if (!readerRef.current || !pathRef.current || lefts.length === 0) return;
        const row = positionOnRoad(to, stops, lefts.length - 1);
        const above = Math.floor(row);
        const below = Math.min(above + 1, lefts.length - 1);
        const left = lefts[above] + (lefts[below] - lefts[above]) * (row - above);
        readerRef.current.style.translate = `${Math.round((left + ROAD_WIDTH / 2) * BLOCK)}px ${Math.round(top + (row + 0.5) * BLOCK)}px`;
        const dug = (Math.round(row) + 1) * BLOCK;
        pathRef.current.style.clipPath = `inset(0 0 ${lefts.length * BLOCK + DEPTH - dug}px 0)`;
    };
    const current = useReadingPosition(walk);
    const onBuilt = React.useEffectEvent(() => walk(position.current));

    React.useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const textures = new Image();
        const build = () => {
            if (!textures.complete || textures.naturalWidth === 0 || list.offsetHeight === 0 || !landRef.current || !pathRef.current) return;
            const middles = [...list.children].map((item) => {
                const { offsetTop, offsetHeight } = item as HTMLElement;
                return offsetTop + offsetHeight / 2;
            });
            // The items are whole blocks tall, so when one turn-off lines up with its name, all of them do
            const top = (middles[0] % BLOCK) - BLOCK / 2;
            const stops = middles.map((middle) => Math.floor((middle - top) / BLOCK));
            const rows = Math.floor((list.offsetHeight - top - DEPTH) / BLOCK);
            const { blocks, lefts } = planRoad(rows, stops);
            road.current = { stops, lefts, top };
            for (const canvas of [landRef.current, pathRef.current]) canvas.style.top = `${top}px`;
            drawLand(landRef.current, textures, blocks, rows);
            drawPath(pathRef.current, textures, blocks, rows);
            onBuilt();
        };
        textures.onload = build;
        textures.src = TEXTURES;
        const observer = new ResizeObserver(build);
        observer.observe(list);
        return () => {
            textures.onload = null;
            observer.disconnect();
        };
    }, []);

    const canvasClass = "pointer-events-none absolute left-0 max-w-none [image-rendering:pixelated]";

    return (
        <nav aria-label="Chapters" data-slot="road" className={cn("relative", className)} {...props}>
            <canvas ref={landRef} aria-hidden className={canvasClass} />
            <canvas ref={pathRef} aria-hidden className={canvasClass} />
            {/* Room at the end, so the road leads on past the last chapter */}
            <ol ref={listRef} className="relative flex flex-col pb-11">
                {CHAPTERS.map(({ id, label }) => (
                    <li key={id} className="flex h-16 items-center [@media(max-height:42rem)]:h-12 [@media(max-height:34rem)]:h-8">
                        <JumpLink
                            to={id}
                            aria-current={id === current ? "location" : undefined}
                            className="ml-21 rounded-md px-2.5 py-1.5 text-[15px] leading-tight text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 aria-[current]:text-foreground"
                        >
                            {label}
                        </JumpLink>
                    </li>
                ))}
            </ol>
            <div ref={readerRef} aria-hidden className="pointer-events-none absolute top-0 left-0">
                <ReaderHead className="-translate-1/2 rounded-none ring-black/70 [&_[data-slot=avatar]]:rounded-none" />
            </div>
        </nav>
    );
}
