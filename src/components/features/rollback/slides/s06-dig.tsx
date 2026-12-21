import { motion, useReducedMotion } from "motion/react";

import { McItemIcon, mcName } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, PopIn, Reveal, stagger, useTimeline } from "../motion-kit.tsx";
import { FAST, blocky } from "../motion.ts";
import { Body, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** The shaft's layers, top to bottom, as shares of its height. */
const LAYERS: Array<{ ground: string | null; share: number; sky?: boolean }> = [
    { ground: null, share: 0.14, sky: true },
    { ground: "grass_side_carried", share: 0.04 },
    { ground: "dirt", share: 0.08 },
    { ground: "stone", share: 0.3 },
    { ground: "deepslate", share: 0.37 },
    { ground: "bedrock", share: 0.07 },
];

/** Where the stone starts and the bedrock begins, as shares of the shaft. */
const SURFACE = 0.26;
const BEDROCK = 0.93;

/** Y level to a share of the shaft: y=64 at the surface, y=-64 at bedrock. */
function depthShare(y: number | null | undefined): number {
    if (y === null || y === undefined) return SURFACE + 0.1;
    const clamped = Math.max(-64, Math.min(64, y));
    return SURFACE + ((64 - clamped) / 128) * (BEDROCK - SURFACE);
}

function bandLabel(fromY: number): { name: string; color: string } {
    if (fromY >= 64) return { name: "Above ground", color: "#7EFC20" };
    if (fromY >= 0) return { name: "Stone layer", color: "#c6c6c6" };
    return { name: "Deepslate", color: "#5fd4ff" };
}

/** Slide 6: a mineshaft drills down to your deepest Y while the counts roll up. */
function DigSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const mining = rollback.data.mining;
    const deepest = depthShare(mining.deepest_y);
    const bands = [...mining.depth_bands].sort((a, b) => b.from_y - a.from_y).filter((band) => band.count > 0);
    const ores = mining.ores.filter((ore) => ore.count > 0).slice(0, 4);
    // Laid end to end, how many times across a 30,000-block world border radius?
    const tunnel = mining.blocks_mined / 30_000;

    useTimeline([
        [250, () => play("dig.gravel", { volume: 0.5 })],
        [550, () => play("dig.stone", { volume: 0.5, pitch: 0.95 })],
        [850, () => play("dig.stone", { volume: 0.5, pitch: 0.85 })],
        [1150, () => play("dig.stone", { volume: 0.55, pitch: 0.75 })],
        [1500, () => play("block.break", { volume: 0.5, pitch: 0.7 })],
    ]);

    return (
        <SlideFrame color="#111014" data-slot="rollback-dig">
            {/* The shaft: a cutaway of the world, drilled down to your deepest Y. */}
            <div className="absolute inset-y-0 left-0 w-[38%] overflow-hidden border-r-[3px] border-black">
                <div className="flex h-full flex-col">
                    {LAYERS.map((layer, i) => {
                        const src = layer.ground ? mcGround(layer.ground) : null;
                        return (
                            <div
                                key={i}
                                style={{
                                    flex: layer.share,
                                    background: layer.sky ? "linear-gradient(#7fb6ff,#b7d6ff)" : undefined,
                                    backgroundImage: src ? `url(${src})` : undefined,
                                    backgroundSize: "40px 40px",
                                    imageRendering: "pixelated",
                                }}
                            />
                        );
                    })}
                </div>
                <motion.div
                    aria-hidden
                    className="absolute left-[40%] w-[20%] origin-top bg-black/85 shadow-[inset_4px_0_0_rgba(0,0,0,.5)]"
                    style={{ top: `${LAYERS[0].share * 100}%`, height: `${(deepest - LAYERS[0].share) * 100}%` }}
                    initial={reduced ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 1.5, delay: 0.2, ease: blocky(12) }}
                />
                {/* The player's marker at the bottom of the shaft. */}
                <motion.div
                    className="absolute left-[40%] grid w-[20%] place-items-center"
                    style={{ top: `calc(${deepest * 100}% - 34px)` }}
                    initial={reduced ? false : { opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...FAST, delay: 1.7 }}
                >
                    <McItemIcon item="minecraft:diamond_pickaxe" size={30} alt="" />
                </motion.div>
                {mining.deepest_y !== null && mining.deepest_y !== undefined ? (
                    <motion.p
                        className="absolute right-1 font-minecraft-seven text-[11px] text-white [text-shadow:1px_1px_0_#000]"
                        style={{ top: `calc(${deepest * 100}% + 4px)` }}
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ ...FAST, delay: 1.8 }}
                    >
                        Y {mining.deepest_y}
                    </motion.p>
                ) : null}
            </div>

            <div className="absolute top-[64px] right-5 left-[calc(38%+18px)]">
                <Reveal>
                    <Kicker className="text-[#E3B341] normal-case">Blocks mined</Kicker>
                </Reveal>
                <p className="mt-1 font-minecraft-ten text-[clamp(38px,12cqw,54px)] leading-[0.95] [text-shadow:4px_4px_0_#000]">
                    <CountUp value={mining.blocks_mined} delay={0.2} duration={1.6} />
                </p>
                <Reveal delay={0.9}>
                    <Body className="mt-2 text-[13px] text-[#cfc8b8]">
                        {tunnel >= 1
                            ? `Laid end to end, a tunnel from Spawn past the world border${tunnel >= 2 ? `, ${Math.floor(tunnel)} times over` : ""}.`
                            : `Top ${Math.max(1, Math.round((1 - mining.percentile) * 100))}% of Everthorn's miners.`}
                    </Body>
                </Reveal>
            </div>

            <div className="absolute top-[40%] right-4 left-[calc(38%+18px)] flex flex-col gap-[clamp(14px,4cqh,36px)] font-minecraft-seven">
                {bands.map((band, i) => {
                    const label = bandLabel(band.from_y);
                    return (
                        <Reveal key={band.from_y} from="right" delay={stagger(i, 1.1)}>
                            <div className="border-l-[3px] pl-2.5" style={{ borderColor: label.color }}>
                                <p className="text-[11px] text-[#a8a29a]">
                                    Y {band.from_y} to {band.to_y}
                                </p>
                                <p className="text-[15px] text-white">{label.name}</p>
                                <p className="text-[12px]" style={{ color: label.color }}>
                                    {band.count.toLocaleString("en-GB")} blocks
                                </p>
                            </div>
                        </Reveal>
                    );
                })}
            </div>

            {ores.length ? (
                <div className="absolute right-4 bottom-[64px] left-[calc(38%+18px)]">
                    <Reveal delay={1.6}>
                        <Kicker className="text-[11px] normal-case">Ores found</Kicker>
                    </Reveal>
                    <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1.5">
                        {ores.map((ore, i) => (
                            <PopIn key={ore.reference} delay={stagger(i, 1.7)} className="flex items-center gap-1.5">
                                <McItemIcon item={ore.reference} size={24} />
                                <span className="min-w-0 font-minecraft-seven text-[12px] leading-tight text-white">
                                    {ore.count.toLocaleString("en-GB")}
                                    <span className="block truncate text-[10px] text-[#a8a29a]">{mcName(ore.reference)}</span>
                                </span>
                            </PopIn>
                        ))}
                    </div>
                </div>
            ) : null}
        </SlideFrame>
    );
}

export { DigSlide };
