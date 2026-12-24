import type OlMap from "ol/Map";
import type { FrameState } from "ol/Map";
import type ImageTile from "ol/ImageTile";
import type TileLayer from "ol/layer/Tile";
import type RenderEvent from "ol/render/Event";
import type XYZ from "ol/source/XYZ";
import type { TileSourceEvent } from "ol/source/Tile";
import { getRenderPixel } from "ol/render";

import { takeFrozenGround } from "@/components/features/map/core/frozen-ground.ts";
import { chunkLook, chunksPerSide, type ChunkLook } from "@/components/features/map/lib/chunk-look.ts";
import { DROP_MS, ENTRANCE_MS, LONGEST_FRAME_MS, patterOf, rippled } from "@/components/features/map/lib/pin-look.ts";
import { tileGrid } from "@/components/features/map/lib/projections.ts";
import { createTurns, nextPattern, type SwitchPattern } from "@/components/features/map/lib/switch-pattern.ts";

/** Time for the old layer's pins to leave. */
const MIN_WAIT_MS = 220;
/** After this, chunks start falling even if some tiles still have to load. Those join in when they arrive. */
const MAX_WAIT_MS = 700;
const MAX_PREPARE_FRAMES = 12;
/** Tiles that still aren't there by now are left to the layer itself. */
const GIVE_UP_MS = 8000;

/** The map's own background (`bg-gray-950`), for places a layer has nothing drawn. */
const VOID = "#030712";

interface LoadedTile {
    /** Missing where the layer has nothing. */
    image?: CanvasImageSource & { width: number; height: number };
    /** When it arrived, on the animation's clock. */
    at: number;
}

interface FallingChunk {
    tile: LoadedTile;
    look: ChunkLook;
    /** Which part of its tile it is, and how many there are in a row. */
    column: number;
    row: number;
    perSide: number;
    /** Its place on the screen, in CSS pixels. */
    left: number;
    top: number;
    size: number;
}

interface LayerFallEvents {
    /** Time to put everything on the layer in place, unseen. That can take a while on a phone. */
    onPrepare: () => void;
    onStart: () => void;
    onLanded: () => void;
    /** Puts the time of day over the pieces that have just been drawn, in device px. */
    onDrawn?: (event: RenderEvent, pieces: (readonly [number, number, number, number])[]) => void;
}

/**
 * Lets a map layer fall into place over the one below it, chunk by chunk, from the middle of the screen
 * outwards. It hides the layer's own drawing meanwhile and draws its tiles itself. Its timing is the
 * same as that of the pins, so each pin lands on ground that's already there.
 */
export function letLayerFall(map: OlMap, layer: TileLayer<XYZ>, { onPrepare, onStart, onLanded, onDrawn }: LayerFallEvents): () => void {
    const source = layer.getSource();
    if (!source) return () => undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pattern: SwitchPattern | null = null;
    let turns: { size: string; of: (x: number, y: number) => number } | null = null;
    const frozenGround = takeFrozenGround(map);
    const tiles = new Map<string, LoadedTile>();
    const created = performance.now();
    let loading = 0;
    /** How far the animation is, in milliseconds. */
    let clock: number | null = null;
    let preparedFrames = 0;
    let lastFrame = 0;
    let allLanded = false;
    let frame = 0;

    const handleLoadStart = () => {
        loading++;
    };
    const handleLoaded = (event: TileSourceEvent) => {
        loading--;
        const tile = event.tile as ImageTile;
        const image = event.type === "tileloadend" ? (tile.getImage() as LoadedTile["image"]) : undefined;
        tiles.set(tile.getTileCoord().join(), { image, at: clock ?? -DROP_MS });
    };

    function chunksOnScreen(frameState: FrameState, now: number): { chunks: FallingChunk[]; complete: boolean } {
        const { center, resolution } = frameState.viewState;
        const [width, height] = frameState.size;
        // Only changes when the window does
        if (turns?.size !== frameState.size.join()) turns = { size: frameState.size.join(), of: createTurns(pattern!, frameState.size) };
        const turnOf = turns.of;
        const level = tileGrid.getZForResolution(resolution);
        const chunks: FallingChunk[] = [];
        let complete = true;

        tileGrid.forEachTileCoord(frameState.extent!, level, (coord) => {
            const tile = tiles.get(coord.join());
            if (!tile) {
                complete = false;
                return;
            }
            const [minX, , maxX, maxY] = tileGrid.getTileCoordExtent(coord);
            const tileSize = (maxX - minX) / resolution;
            const tileLeft = (minX - center[0]) / resolution + width / 2;
            const tileTop = (center[1] - maxY) / resolution + height / 2;
            const perSide = chunksPerSide(tileSize);
            const size = tileSize / perSide;

            for (let row = 0; row < perSide; row++) {
                const top = tileTop + row * size;
                if (top > height || top + size < 0) continue;
                for (let column = 0; column < perSide; column++) {
                    const left = tileLeft + column * size;
                    if (left > width || left + size < 0) continue;
                    const order = turnOf(left + size / 2, top + size / 2);
                    const turn = reducedMotion
                        ? now / DROP_MS
                        : rippled(now / ENTRANCE_MS, order, patterOf(`${coord.join()}:${column}:${row}`));
                    // A tile that arrived after its turn falls right away
                    const progress = Math.min(1, turn, (now - tile.at) / DROP_MS);
                    if (progress < 1) complete = false;
                    if (progress > 0) chunks.push({ tile, look: chunkLook(progress, reducedMotion), column, row, perSide, left, top, size });
                }
            }
        });
        return { chunks, complete };
    }

    function draw(event: RenderEvent, chunk: FallingChunk) {
        const context = event.context as CanvasRenderingContext2D;
        const { tile, column, row, perSide, left, top, size } = chunk;
        const { scale, opacity } = chunk.look;
        const grow = (size * (scale - 1)) / 2;
        // Rounded edges, so neighbours that have landed fit together without a seam
        const box = (x0: number, y0: number, x1: number, y1: number) => {
            const from = getRenderPixel(event, [x0, y0]).map(Math.round);
            const to = getRenderPixel(event, [x1, y1]).map(Math.round);
            return [from[0], from[1], to[0] - from[0], to[1] - from[1]] as const;
        };

        const place = box(left - grow, top - grow, left + size + grow, top + size + grow);
        context.globalAlpha = opacity;
        context.fillStyle = VOID;
        context.fillRect(...place);
        if (!tile.image) return place;
        const partWidth = tile.image.width / perSide;
        const partHeight = tile.image.height / perSide;
        context.drawImage(tile.image, column * partWidth, row * partHeight, partWidth, partHeight, ...place);
        return place;
    }

    const handlePrerender = (event: RenderEvent) => {
        const context = event.context as CanvasRenderingContext2D;
        context.save();
        // Nothing fits through an empty shape, but the layer still loads its tiles
        context.beginPath();
        context.clip();
    };
    const handlePostrender = (event: RenderEvent) => {
        const context = event.context as CanvasRenderingContext2D;
        context.restore();
        if (frozenGround) context.drawImage(frozenGround, 0, 0, context.canvas.width, context.canvas.height);
        if (clock === null || !event.frameState) return;
        context.save();
        const { chunks, complete } = chunksOnScreen(event.frameState, clock);
        context.imageSmoothingEnabled = false;
        const pieces = chunks.map((chunk) => draw(event, chunk));
        context.restore();
        onDrawn?.(event, pieces);
        allLanded = complete;
    };

    const step = (now: number) => {
        const elapsed = now - lastFrame;
        lastFrame = now;
        const waited = performance.now() - created;
        if (clock !== null) {
            if (allLanded || waited > GIVE_UP_MS) {
                onLanded();
                return;
            }
            clock += Math.min(elapsed, LONGEST_FRAME_MS);
        } else if (pattern) {
            // Starts once the map is running smoothly again
            preparedFrames++;
            if ((preparedFrames > 2 && elapsed < LONGEST_FRAME_MS) || preparedFrames > MAX_PREPARE_FRAMES) {
                clock = 0;
                onStart();
            }
        } else if ((waited > MIN_WAIT_MS && loading === 0 && tiles.size > 0) || waited > MAX_WAIT_MS) {
            pattern = nextPattern();
            onPrepare();
        }
        if (clock !== null) layer.changed();
        frame = requestAnimationFrame(step);
    };

    source.on("tileloadstart", handleLoadStart);
    source.on(["tileloadend", "tileloaderror"], handleLoaded as (event: unknown) => void);
    layer.on("prerender", handlePrerender);
    layer.on("postrender", handlePostrender);
    frame = requestAnimationFrame(step);
    map.render();

    return () => {
        cancelAnimationFrame(frame);
        source.un("tileloadstart", handleLoadStart);
        source.un(["tileloadend", "tileloaderror"], handleLoaded as (event: unknown) => void);
        layer.un("prerender", handlePrerender);
        layer.un("postrender", handlePostrender);
        layer.changed();
    };
}
