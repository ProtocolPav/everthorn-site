import { motion, useReducedMotion } from "motion/react";

import { McItemIcon, mcName } from "@/components/features/rollback/mc/index.ts";
import { mcGround, mcIcon } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, Reveal, stagger, useTimeline } from "../motion-kit.tsx";
import { SNAP } from "../motion.ts";
import { Body, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** Blocks from bedrock to the build limit. */
const WORLD_HEIGHT = 384;

/** Slide 7: your building palette, placed row by row like blocks. */
function BuildSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const building = rollback.data.building;
    const mined = rollback.data.mining.blocks_mined;
    const palette = building.palette.filter((entry) => entry.count > 0);
    const top = palette.slice(0, 5);
    const stripTotal = palette.slice(0, 8).reduce((sum, entry) => sum + entry.count, 0) || 1;
    const towers = Math.floor(building.blocks_placed / WORLD_HEIGHT);
    const bricks = mcGround("brick");

    useTimeline(top.map((_, i) => [700 + i * 120, () => play("dig.wood", { volume: 0.4, pitch: 0.9 + i * 0.08 })] as [number, () => void]));

    let ratio: string | null = null;
    if (mined > 0 && building.blocks_placed > 0) {
        const r = building.blocks_placed / mined;
        ratio = r >= 1 ? `You placed more than you mined: ${r.toFixed(1)} for every 1.` : `You put back ${Math.round(r * 10)} blocks for every 10 you took.`;
    }

    return (
        <SlideFrame color="#F4EDDF" className="text-[#221d18]" data-slot="rollback-build">
            <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-[36%]"
                style={{ backgroundImage: bricks ? `url(${bricks})` : undefined, backgroundSize: "48px 48px", imageRendering: "pixelated" }}
            />
            <div aria-hidden className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-black/35 to-black/65" />

            <div className="absolute inset-x-7 top-[64px] text-[#F4EDDF]">
                <Reveal>
                    <Kicker className="text-[14px] text-[#FFD9A0] normal-case">Blocks placed</Kicker>
                </Reveal>
                <p className="mt-1 font-minecraft-ten text-[clamp(56px,19cqw,84px)] leading-[0.9] [text-shadow:5px_5px_0_#000]">
                    <CountUp value={building.blocks_placed} duration={1.4} />
                </p>
                <Reveal delay={0.5}>
                    <Body className="mt-3 text-[#f1e6d4]">
                        {towers > 0 ? `Stacked up, that's ${towers.toLocaleString("en-GB")} towers to the build limit.` : "Every one of them placed by hand."}
                        {ratio ? ` ${ratio}` : ""}
                    </Body>
                </Reveal>
            </div>

            <motion.div
                className="absolute inset-x-5 top-[33%] border-[3px] border-[#221d18] bg-[#fff8ea] px-4 pt-4 pb-2 shadow-[6px_6px_0_#221d18]"
                initial={reduced ? false : { y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ ...SNAP, delay: 0.5 }}
            >
                <h3 className="mb-2 font-minecraft-ten text-[24px]">Your palette</h3>
                {top.length ? (
                    top.map((entry, i) => (
                        <motion.div
                            key={entry.reference}
                            className="flex items-center gap-3 border-t-2 border-[#eadfc8] py-[clamp(4px,1cqh,9px)]"
                            initial={reduced ? false : { opacity: 0, y: -18, scale: 1.08 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ ...SNAP, delay: stagger(i, 0.7) * 2 }}
                        >
                            <span className="w-5 font-minecraft-ten text-[22px] text-[#7F5604]">{i + 1}</span>
                            <McItemIcon item={entry.reference} size={34} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-minecraft-seven text-[15px]">{mcName(entry.reference)}</p>
                                <p className="truncate font-minecraft-seven text-[11px] text-[#6b5f50]">{entry.reference}</p>
                            </div>
                            <span className="font-minecraft-seven text-[15px] tabular-nums">{entry.count.toLocaleString("en-GB")}</span>
                        </motion.div>
                    ))
                ) : (
                    <Body className="pb-2 text-[#5a4f43]">Not a single block placed. A true minimalist.</Body>
                )}
            </motion.div>

            {palette.length ? (
                <div className="absolute inset-x-5 bottom-[76px]">
                    <div className="flex h-[26px] overflow-hidden border-[3px] border-[#221d18]">
                        {palette.slice(0, 8).map((entry, i) => {
                            const src = mcIcon(entry.reference);
                            return (
                                <motion.div
                                    key={entry.reference}
                                    title={mcName(entry.reference)}
                                    className="h-full origin-left"
                                    style={{
                                        flex: entry.count / stripTotal,
                                        backgroundImage: src ? `url(${src})` : undefined,
                                        backgroundColor: "#8b8b8b",
                                        backgroundSize: "20px 20px",
                                        imageRendering: "pixelated",
                                    }}
                                    initial={reduced ? false : { scaleX: 0 }}
                                    animate={{ scaleX: 1 }}
                                    transition={{ ...SNAP, delay: stagger(i, 1.5) }}
                                />
                            );
                        })}
                    </div>
                    <Reveal delay={1.9}>
                        <p className="mt-2 font-minecraft-seven text-[12px] leading-normal text-[#5a4f43]">Your palette in proportion.</p>
                    </Reveal>
                </div>
            ) : null}
        </SlideFrame>
    );
}

export { BuildSlide };
