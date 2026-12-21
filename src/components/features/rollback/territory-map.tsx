import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { RMap, useOL } from "rlayers";
import { Feature, Overlay } from "ol";
import { LineString, Point, Polygon } from "ol/geom";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { Circle as CircleStyle, Fill, Stroke, Style } from "ol/style";
import type { Coordinate } from "ol/coordinate";
import type { Extent } from "ol/extent";
import type { FeatureLike } from "ol/Feature";
import { motion, useReducedMotion } from "motion/react";

import { WorldTileLayer } from "@/components/features/map/layers/tile-layer.tsx";
import { MapViewSetup } from "@/components/features/map/core/map-view.tsx";
import { fromLegacyZoom, minecraftViewProjection } from "@/components/features/map/lib/projections.ts";
import type { TerritoryOut } from "@/components/features/rollback/types";

import { POP } from "./motion.ts";

/**
 * The real Everthorn overworld under a player's chunk heatmap, for the territory slide.
 * Static: no interactions, no controls, and no pointer events, so the story player's
 * taps and swipes go straight through. OpenLayers touches `window`, so load this lazily
 * and only in the browser.
 */

const CHUNK = 16;
const LAYER = "overworld";

/** Seconds from the slide starting: when chunks begin, how long they take to spread, and the line. */
const CHUNKS_START = 0.6;
const CHUNKS_SPREAD = 0.9;
const CHUNK_POP = 0.22;
const LINE_START = 1.65;
const LINE_DRAW = 0.5;
const DONE = LINE_START + LINE_DRAW;

/** Cool to hot, in block colours: lapis, diamond, gold, copper, redstone. No green, so it reads on grass. */
const HEAT = ["#4a6ee0", "#2fc4d4", "#f2c230", "#e5701e", "#d0241c"];

function hex(color: string, alpha: number): string {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha.toFixed(3)})`;
}

function heatColor(t: number): string {
    return HEAT[Math.min(HEAT.length - 1, Math.floor(t * HEAT.length))];
}

/** Overshoots a little before settling, like motion's POP. */
function easeOutBack(t: number): number {
    const c = 1.9;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

function clamp01(t: number): number {
    return Math.min(1, Math.max(0, t));
}

interface Cell {
    x: number;
    z: number;
    /** 0–1 between the quietest and busiest chunk, on a log scale so a few busy ones don't wash the rest out. */
    t: number;
    /** Seconds from the slide starting. */
    delay: number;
}

function buildCells(heatmap: TerritoryOut["heatmap"]): Cell[] {
    const ranked = [...heatmap].sort((a, b) => b.count - a.count);
    const hi = Math.log1p(ranked[0]?.count ?? 1);
    const lo = Math.log1p(ranked[ranked.length - 1]?.count ?? 0);
    // Busiest chunks first, so the territory spreads out from its heart.
    return ranked.map((c, i) => ({
        x: c.x,
        z: c.z,
        t: hi > lo ? (Math.log1p(c.count) - lo) / (hi - lo) : 1,
        delay: CHUNKS_START + (ranked.length > 1 ? i / (ranked.length - 1) : 0) * CHUNKS_SPREAD,
    }));
}

/**
 * Blocks to frame: the chunks holding 90% of the player's actions plus home, padded, and at
 * least 20 chunks across. A handful of far-flung trips shouldn't shrink the rest to specks.
 */
function frameExtent(heatmap: TerritoryOut["heatmap"], home: { x: number; z: number } | null): Extent {
    const ranked = [...heatmap].sort((a, b) => b.count - a.count);
    const total = ranked.reduce((s, c) => s + c.count, 0);
    const kept: { x: number; z: number }[] = home ? [home] : [];
    let sum = 0;
    for (const c of ranked) {
        kept.push(c);
        sum += c.count;
        if (sum >= total * 0.9) break;
    }
    let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const c of kept) {
        minX = Math.min(minX, c.x * CHUNK);
        minZ = Math.min(minZ, c.z * CHUNK);
        maxX = Math.max(maxX, (c.x + 1) * CHUNK);
        maxZ = Math.max(maxZ, (c.z + 1) * CHUNK);
    }
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    // Square, because the frame is; 15% padding on each side.
    const half = Math.max(maxX - minX, maxZ - minZ, CHUNK * 20) * 0.65;
    return [cx - half, cz - half, cx + half, cz + half];
}

interface HeatLayerProps {
    cells: Cell[];
    /** How wide to draw each chunk, in blocks: at least a chunk, more when zoomed far out. */
    cellSize: number;
    home: Coordinate | null;
    furthest: Coordinate | null;
    startedAt: number;
    reduced: boolean;
}

/** The chunk squares and the line to the furthest point, drawn by one animation clock. */
function HeatLayer({ cells, cellSize, home, furthest, startedAt, reduced }: HeatLayerProps) {
    const { map } = useOL();

    useEffect(() => {
        let clock = reduced ? DONE : (performance.now() - startedAt) / 1000;

        // Drawn bigger than a chunk when zoomed out, centred on it. Quietest first, so where
        // squares overlap the busiest chunks stay on top.
        const half = cellSize / 2;
        const features = [...cells].reverse().map((cell) => {
            const cx = (cell.x + 0.5) * CHUNK;
            const cz = (cell.z + 0.5) * CHUNK;
            const feature = new Feature(
                new Polygon([
                    [
                        [cx - half, cz - half],
                        [cx + half, cz - half],
                        [cx + half, cz + half],
                        [cx - half, cz + half],
                        [cx - half, cz - half],
                    ],
                ]),
            );
            feature.set("cell", cell);
            return feature;
        });

        // Dims the tiles a touch so the heat reads on any terrain.
        const dim = new Feature(new Polygon([[[-1e5, -1e5], [1e5, -1e5], [1e5, 1e5], [-1e5, 1e5], [-1e5, -1e5]]]));
        dim.setStyle(new Style({ fill: new Fill({ color: "rgba(20,14,8,0.32)" }) }));

        const line = home && furthest ? new Feature(new LineString([home, home])) : null;
        if (line) line.set("line", true);
        const end = furthest ? new Feature(new Point(furthest)) : null;
        if (end) end.set("end", true);

        const lineStyle = [
            new Style({ stroke: new Stroke({ color: "rgba(0,0,0,0.55)", width: 5, lineDash: [8, 6], lineCap: "butt" }) }),
            new Style({ stroke: new Stroke({ color: "#F4EDDF", width: 2.5, lineDash: [8, 6], lineCap: "butt" }) }),
        ];

        const style = (feature: FeatureLike): Style | Style[] | undefined => {
            if (feature.get("line")) return clock >= LINE_START ? lineStyle : undefined;
            if (feature.get("end")) {
                const t = clamp01((clock - LINE_START - LINE_DRAW) / CHUNK_POP);
                if (t <= 0) return undefined;
                return new Style({
                    image: new CircleStyle({
                        radius: 5 * easeOutBack(t),
                        fill: new Fill({ color: "#F4EDDF" }),
                        stroke: new Stroke({ color: "#221d18", width: 2 }),
                    }),
                });
            }
            const cell = feature.get("cell") as Cell | undefined;
            if (!cell) return undefined;
            const t = clamp01((clock - cell.delay) / CHUNK_POP);
            if (t <= 0) return undefined;
            const color = heatColor(cell.t);
            const s = easeOutBack(t);
            const geometry =
                s === 1
                    ? undefined
                    : (() => {
                          const g = (feature.getGeometry() as Polygon).clone();
                          g.scale(s, s, [(cell.x + 0.5) * CHUNK, (cell.z + 0.5) * CHUNK]);
                          return g;
                      })();
            return new Style({
                geometry,
                fill: new Fill({ color: hex(color, (0.42 + cell.t * 0.36) * t) }),
                stroke: new Stroke({ color: hex("#120d08", 0.35 * t), width: 1 }),
            });
        };

        const source = new VectorSource({ features: [...features, ...(line ? [line] : []), ...(end ? [end] : [])] });
        const layer = new VectorLayer({ source, style, zIndex: 10, updateWhileAnimating: true });
        const dimLayer = new VectorLayer({ source: new VectorSource({ features: [dim] }), zIndex: 5 });
        map.addLayer(dimLayer);
        map.addLayer(layer);

        const updateLine = () => {
            if (!line || !home || !furthest) return;
            const k = clamp01((clock - LINE_START) / LINE_DRAW);
            const eased = 1 - (1 - k) ** 3;
            line.getGeometry()?.setCoordinates([home, [home[0] + (furthest[0] - home[0]) * eased, home[1] + (furthest[1] - home[1]) * eased]]);
        };
        updateLine();

        let frame = 0;
        const tick = () => {
            clock = (performance.now() - startedAt) / 1000;
            updateLine();
            layer.changed();
            if (clock < DONE + CHUNK_POP) frame = requestAnimationFrame(tick);
        };
        if (!reduced) frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            map.removeLayer(layer);
            map.removeLayer(dimLayer);
        };
    }, [map, cells, cellSize, home, furthest, startedAt, reduced]);

    return null;
}

/** The home chunk's marker, an HTML overlay so it can pulse with motion. */
function HomeMarker({ position, delay }: { position: Coordinate; delay: number }) {
    const { map } = useOL();
    const reduced = useReducedMotion();
    const [element] = useState(() => document.createElement("div"));

    useEffect(() => {
        const overlay = new Overlay({ element, position, positioning: "center-center", stopEvent: false });
        map.addOverlay(overlay);
        // OpenLayers makes overlays catch the pointer; the story player needs every tap.
        const container = element.parentElement;
        if (container) container.style.pointerEvents = "none";
        return () => {
            map.removeOverlay(overlay);
        };
    }, [map, element, position]);

    return createPortal(
        <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.2 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...POP, delay }}
        >
            <motion.div
                className="size-4 rotate-45 border-2 border-[#221d18] bg-white shadow-[0_0_0_2px_rgba(255,255,255,.35)]"
                animate={reduced ? undefined : { scale: [1, 1.25, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
            />
        </motion.div>,
        element,
    );
}

interface TerritoryMapProps {
    territory: TerritoryOut;
    /** `performance.now()` when the slide mounted; the chunk animation is timed from it. */
    startedAt: number;
    /** When the home marker pops in, in seconds from the slide starting. */
    homeDelay: number;
}

function TerritoryMap({ territory, startedAt, homeDelay }: TerritoryMapProps) {
    const reduced = useReducedMotion() ?? false;
    const { heatmap, home_chunk, furthest } = territory;
    const homeChunk = home_chunk ?? heatmap.reduce<TerritoryOut["heatmap"][number] | null>((m, c) => (!m || c.count > m.count ? c : m), null);

    const cells = useMemo(() => buildCells(heatmap), [heatmap]);
    const [fit] = useState<Extent | undefined>(() => (heatmap.length > 0 ? frameExtent(heatmap, homeChunk) : undefined));
    // At least 1/36 of the frame across, so chunks read as squares however far out the map is.
    const cellSize = fit ? Math.max(CHUNK, (fit[2] - fit[0]) / 36) : CHUNK;
    const home = useMemo<Coordinate | null>(
        () => (homeChunk ? [(homeChunk.x + 0.5) * CHUNK, (homeChunk.z + 0.5) * CHUNK] : null),
        [homeChunk?.x, homeChunk?.z],
    );
    const end = useMemo<Coordinate | null>(() => (furthest ? [furthest.x + 0.5, furthest.z + 0.5] : null), [furthest?.x, furthest?.z]);

    // Without a heatmap: home if we know it, else spawn, a little zoomed out.
    const center: Coordinate = home ?? [0, 0];
    const zoom = fromLegacyZoom(-2);

    return (
        <RMap
            initial={{ center, zoom }}
            projection={minecraftViewProjection}
            noDefaultControls={true}
            noDefaultInteractions={true}
            className="pointer-events-none relative size-full bg-[#1b1712] [&_*]:pointer-events-none"
        >
            <MapViewSetup center={center} zoom={zoom} fit={fit} />
            <WorldTileLayer layer={LAYER} />
            <HeatLayer cells={cells} cellSize={cellSize} home={home} furthest={end} startedAt={startedAt} reduced={reduced} />
            {home ? <HomeMarker position={home} delay={homeDelay} /> : null}
        </RMap>
    );
}

export { TerritoryMap };
export default TerritoryMap;
