import { motion, useReducedMotion } from "motion/react";

import { McItemIcon, McSlot, McTooltip, mcName } from "@/components/features/rollback/mc/index.ts";

import { PopIn, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP } from "../motion.ts";
import { Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

function percent(share: number): string {
    return `${Math.round(share * 100)}%`;
}

/** Slide 8: the item you never put down, as an enchanted tooltip. */
function MainHandSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const top = rollback.data.main_hand.top.filter((entry) => entry.count > 0);
    const main = top[0];
    const runners = top.slice(1, 3);
    const hotbar = Array.from({ length: 9 }, (_, i) => top[i]?.item ?? null);

    useTimeline([
        [450, () => play("ui.pop", { pitch: 0.8 })],
        [900, () => play("block.enchant", { volume: 0.5 })],
    ]);

    return (
        <SlideFrame
            data-slot="rollback-mainhand"
            style={{ background: "radial-gradient(circle at 50% 30%, #3a1d5e 0, #170b26 55%, #0a0612 100%)" }}
        >
            <div className="absolute inset-x-7 top-[64px] text-center">
                <Reveal>
                    <Kicker className="text-[14px] text-[#d1b3ff] normal-case">The thing in your hand</Kicker>
                </Reveal>
                <Stamp delay={0.15}>
                    <h2 className="mt-1.5 font-minecraft-ten text-[clamp(28px,9cqw,36px)] leading-[1.05] [text-shadow:3px_3px_0_#000]">
                        {main ? "You never put it down" : "Empty-handed"}
                    </h2>
                </Stamp>
            </div>

            {main ? (
                <>
                    <div className="absolute top-[19%] left-1/2 grid size-[clamp(120px,22cqh,184px)] -translate-x-1/2 place-items-center">
                        <motion.div
                            className="relative size-full"
                            initial={reduced ? false : { scale: 0, rotate: -30 }}
                            animate={reduced ? undefined : { scale: 1, rotate: 0, y: [0, -6, 0] }}
                            transition={{ scale: { ...POP, delay: 0.4 }, rotate: { ...POP, delay: 0.4 }, y: { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 1.2 } }}
                        >
                            <McItemIcon item={main.item} size={184} className="drop-shadow-[0_8px_0_rgba(0,0,0,.4)]" style={{ width: "100%", height: "100%" }} />
                            {/* The enchantment glint, sweeping across the item. */}
                            {reduced ? null : (
                                <motion.div
                                    aria-hidden
                                    className="pointer-events-none absolute inset-0 mix-blend-screen"
                                    style={{
                                        background: "linear-gradient(115deg, transparent 30%, rgba(170,120,255,.55) 45%, transparent 60%)",
                                        backgroundSize: "250% 100%",
                                        maskImage: "radial-gradient(circle, black 55%, transparent 72%)",
                                    }}
                                    animate={{ backgroundPositionX: ["120%", "-120%"] }}
                                    transition={{ duration: 2.2, repeat: Infinity, ease: "linear", delay: 0.9 }}
                                />
                            )}
                        </motion.div>
                    </div>

                    <Reveal delay={0.9} className="absolute inset-x-9 top-[45%]">
                        <McTooltip
                            title={mcName(main.item)}
                            tone="enchanted"
                            className="px-4 py-3 [&>div]:text-[15px] [&>div]:leading-[1.55]"
                        >
                            <p className="mt-2.5 text-[15px] text-[#AAAAAA]">When in Main Hand:</p>
                            <p className="text-[15px] text-[#5555FF]">{percent(main.share)} of everything you did</p>
                            <p className="text-[15px] text-[#5555FF]">{main.count.toLocaleString("en-GB")} uses</p>
                            <p className="mt-2.5 text-[13px] text-[#8a8a8a]">{main.item}</p>
                        </McTooltip>
                    </Reveal>

                    <div className="absolute bottom-[96px] left-1/2 flex -translate-x-1/2 border-2 border-black bg-black">
                        {hotbar.map((item, i) => (
                            <PopIn key={i} delay={stagger(i, 1.4)}>
                                <McSlot item={item} size={36} selected={i === 0} className={i === 0 ? "relative z-10" : undefined} />
                            </PopIn>
                        ))}
                    </div>
                    {runners.length ? (
                        <Reveal delay={2} className="absolute inset-x-0 bottom-[66px] text-center">
                            <p className="font-minecraft-seven text-[12px] text-[#c9b8e0]">
                                Runner-up: {runners.map((entry) => `${mcName(entry.item)} (${percent(entry.share)})`).join(" · ")}
                            </p>
                        </Reveal>
                    ) : null}
                </>
            ) : (
                <Reveal delay={0.4} className="absolute inset-x-9 top-[40%] text-center">
                    <p className="font-minecraft-seven text-[15px] text-[#e4dccb]">We couldn't see anything in your hand this year. Fists it is.</p>
                </Reveal>
            )}
        </SlideFrame>
    );
}

export { MainHandSlide };
