import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { CountUp, PopIn, Reveal, Stamp, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

// OpenLayers touches `window` on import, so the map loads only in the browser, after mount.
const loadTerritoryMap = () => import("../territory-map.tsx");
const TerritoryMap = lazy(loadTerritoryMap);

// Fetch the map code while the earlier slides play, so it's ready by the time this one shows.
if (typeof window !== "undefined") {
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1500));
    idle(() => void loadTerritoryMap());
}

/** When the home marker pops in, in seconds; matches the pop sound below. */
const HOME_DELAY = 1.5;

function topShare(percentile: number): string {
    const top = Math.max(1, Math.round((1 - percentile) * 100));
    return `top ${top}%`;
}

/** Slide 12: a heatmap of the chunks you touched, centred on your home chunk. */
function TerritorySlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { territory, projects } = rollback.data;
    const home = territory.home_chunk ?? territory.heatmap[0] ?? { x: 0, z: 0 };
    const furthest = territory.furthest;

    const homeShare = useMemo(() => {
        const total = territory.heatmap.reduce((s, c) => s + c.count, 0);
        const own = territory.heatmap.find((c) => c.x === home.x && c.z === home.z)?.count ?? 0;
        return total > 0 ? own / total : 0;
    }, [territory.heatmap, home.x, home.z]);

    // The map's animation is timed from here, so it stays in step however long its code takes to load.
    const [startedAt] = useState(() => performance.now());
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const km2 = (territory.chunks * 256) / 1_000_000;
    const empty = territory.heatmap.length === 0;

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

            {/* The map itself: the live world map in a filled-map frame. Static, so taps and swipes pass through. */}
            <motion.div
                className="absolute top-[37%] left-1/2 w-[78%] max-w-[340px] -translate-x-1/2"
                initial={reduced ? false : { rotate: -8, scale: 0.7, opacity: 0 }}
                animate={{ rotate: -2, scale: 1, opacity: 1 }}
                transition={{ ...SNAP, delay: 0.3 }}
            >
                <div
                    data-slot="territory-map"
                    className="pointer-events-none relative aspect-square overflow-hidden border-[6px] border-[#7F5604] bg-[#1b1712] shadow-[6px_6px_0_rgba(0,0,0,.5)]"
                >
                    {mounted ? (
                        <Suspense fallback={null}>
                            <TerritoryMap territory={territory} startedAt={startedAt} homeDelay={HOME_DELAY} />
                        </Suspense>
                    ) : null}
                    {empty ? (
                        <PopIn delay={0.8} className="absolute inset-x-4 top-4 text-center">
                            <span className="border-2 border-black bg-[#221d18]/90 px-2 py-1 font-minecraft-seven text-[11px] text-[#F4EDDF]">
                                No chunks on record yet. Spawn's still waiting.
                            </span>
                        </PopIn>
                    ) : null}
                </div>
                <PopIn delay={1.7} className="absolute -bottom-4 left-3 rotate-2">
                    <div className="border-2 border-black bg-[#221d18] px-2 py-1 font-minecraft-seven text-[11px] text-[#F4EDDF]">
                        {empty && !territory.home_chunk ? "Spawn 0, 0" : <>Home {home.x * 16}, {home.z * 16} · {Math.round(homeShare * 100)}% of everything you did</>}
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
