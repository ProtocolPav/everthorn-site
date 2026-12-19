import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";

import { mcExtra } from "@/lib/mc-assets.ts";

import { CountUp, PopIn, Reveal, Stamp, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** Cells around the home chunk drawn on the map; anything further is clipped. */
const RADIUS = 14;

function heatColor(t: number): string {
    // Pale parchment ink to deep Everthorn red.
    if (t > 0.66) return "#8E1E1E";
    if (t > 0.33) return "#C8921A";
    if (t > 0.12) return "#E3B341";
    return "#b9a57a";
}

function topShare(percentile: number): string {
    const top = Math.max(1, Math.round((1 - percentile) * 100));
    return `top ${top}%`;
}

/** Slide 12: a heatmap of the chunks you touched, centred on your home chunk. */
function TerritorySlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { territory, projects } = rollback.data;
    const home = territory.home_chunk ?? territory.heatmap[0] ?? { x: 0, z: 0 };

    const cells = useMemo(() => {
        const max = territory.heatmap.reduce((m, c) => Math.max(m, c.count), 1);
        return territory.heatmap
            .map((c) => ({ dx: c.x - home.x, dz: c.z - home.z, t: c.count / max }))
            .filter((c) => Math.abs(c.dx) <= RADIUS && Math.abs(c.dz) <= RADIUS)
            .map((c) => ({ ...c, d: Math.hypot(c.dx, c.dz) }))
            .sort((a, b) => a.d - b.d);
    }, [territory.heatmap, home.x, home.z]);

    const homeShare = useMemo(() => {
        const total = territory.heatmap.reduce((s, c) => s + c.count, 0);
        const own = territory.heatmap.find((c) => c.x === home.x && c.z === home.z)?.count ?? 0;
        return total > 0 ? own / total : 0;
    }, [territory.heatmap, home.x, home.z]);

    // The furthest point, pinned to the map's edge in its direction.
    const furthest = territory.furthest;
    const arrow = furthest
        ? (() => {
              const dx = furthest.x - home.x;
              const dz = furthest.z - home.z;
              const scale = RADIUS / Math.max(Math.abs(dx), Math.abs(dz), 1);
              const k = Math.min(1, scale);
              return { x: dx * k, z: dz * k, angle: (Math.atan2(dz, dx) * 180) / Math.PI };
          })()
        : null;

    const km2 = (territory.chunks * 256) / 1_000_000;
    const size = RADIUS * 2 + 1;
    const map = mcExtra("map_filled");

    useTimeline([
        [300, () => play("ui.map", { volume: 0.6 })],
        [1500, () => play("ui.pop", { pitch: 1.3 })],
    ]);

    return (
        <SlideFrame color="#2b241c" data-slot="slide-territory">
            <div className="absolute inset-x-6 top-[10%]">
                <Reveal>
                    <Kicker>Your territory</Kicker>
                </Reveal>
                <Stamp delay={0.1} className="mt-2">
                    <Headline className="text-[34px]">
                        You left a mark on <span className="text-[#E3B341]"><CountUp value={territory.chunks} delay={0.2} /></span> chunks
                    </Headline>
                </Stamp>
                <Reveal delay={0.35} className="mt-3">
                    <Body>
                        That's about {km2 < 10 ? km2.toFixed(1) : Math.round(km2)} km² of Everthorn, {topShare(territory.percentile)} of explorers.
                        {furthest ? ` Furthest from home: ${Math.round(furthest.distance).toLocaleString("en-GB")} blocks out.` : ""}
                    </Body>
                </Reveal>
            </div>

            {/* The map itself: a parchment square with the game's filled-map texture as grain. */}
            <motion.div
                className="absolute top-[37%] left-1/2 w-[78%] max-w-[340px] -translate-x-1/2"
                initial={reduced ? false : { rotate: -8, scale: 0.7, opacity: 0 }}
                animate={{ rotate: -2, scale: 1, opacity: 1 }}
                transition={{ ...SNAP, delay: 0.3 }}
            >
                <div
                    className="relative aspect-square border-[6px] border-[#7F5604] bg-[#e8d9b0] shadow-[6px_6px_0_rgba(0,0,0,.5)]"
                    style={{
                        backgroundImage: map ? `url(${map})` : undefined,
                        backgroundSize: "48px 48px",
                        backgroundBlendMode: "soft-light",
                        imageRendering: "pixelated",
                    }}
                >
                    <svg viewBox={`${-RADIUS - 0.5} ${-RADIUS - 0.5} ${size} ${size}`} className="absolute inset-0 size-full" shapeRendering="crispEdges">
                        {cells.map((cell, i) => (
                            <motion.rect
                                key={i}
                                x={cell.dx - 0.5}
                                y={cell.dz - 0.5}
                                width={1}
                                height={1}
                                fill={heatColor(cell.t)}
                                initial={reduced ? false : { opacity: 0 }}
                                animate={{ opacity: 0.55 + cell.t * 0.45 }}
                                transition={{ duration: 0.12, delay: 0.55 + Math.min(1, i / cells.length) * 0.9 }}
                            />
                        ))}
                        {arrow ? (
                            <motion.g
                                initial={reduced ? false : { opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ ...POP, delay: 1.6 }}
                                style={{ transformOrigin: `${arrow.x}px ${arrow.z}px`, transformBox: "fill-box" }}
                            >
                                <line x1={0} y1={0} x2={arrow.x} y2={arrow.z} stroke="#221d18" strokeWidth={0.25} strokeDasharray="0.6 0.5" />
                                <circle cx={arrow.x} cy={arrow.z} r={0.8} fill="#221d18" />
                            </motion.g>
                        ) : null}
                    </svg>
                    {/* Home marker: the map's own white player pip, pulsing. */}
                    <PopIn delay={1.5} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <motion.div
                            className="size-4 rotate-45 border-2 border-[#221d18] bg-white"
                            animate={reduced ? undefined : { scale: [1, 1.25, 1] }}
                            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                    </PopIn>
                </div>
                <PopIn delay={1.7} className="absolute -bottom-4 left-3 rotate-2">
                    <div className="border-2 border-black bg-[#221d18] px-2 py-1 font-minecraft-seven text-[11px] text-[#F4EDDF]">
                        Home {home.x * 16}, {home.z * 16} · {Math.round(homeShare * 100)}% of everything you did
                    </div>
                </PopIn>
            </motion.div>

            <motion.div
                className="absolute inset-x-6 bottom-[6%] flex justify-between font-minecraft-seven text-[13px] text-[#bdb3a0]"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: 1.9 }}
            >
                <span>
                    Projects <span className="text-[#F4EDDF]">{projects.joined} joined · {projects.created} founded</span>
                </span>
                <span>
                    Map pins <span className="text-[#F4EDDF]">{projects.pins}</span>
                </span>
            </motion.div>
        </SlideFrame>
    );
}

export { TerritorySlide };
