import { useState } from "react";
import { motion } from "motion/react";

import { McButton } from "@/components/common/mc/index.ts";

import { CountUp, PopIn, Stamp, useTimeline } from "../motion-kit.tsx";
import { FAST, POP, STAGGER } from "../motion.ts";
import { Body, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const LOADING_COLORS = ["#5d9b3a", "#866043", "#7d7d7d", "#4d4d52", "#3a3a3f", "#d6c79a", "#5d9b3a", "#866043", "#7d7d7d", "#4d4d52"];

/** Slide 1: a server console rewinds the world, then the title stamps in. */
function BootSlide({ rollback, server, onNext, play }: SlideProps) {
    const [lines, setLines] = useState(0);
    const [loaded, setLoaded] = useState(0);
    const events = server ? server.totals.blocks_mined + server.totals.blocks_placed + server.totals.kills + server.totals.deaths : null;
    const name = rollback.gamertag ?? "you";

    const timeline: Array<[number, () => void]> = [];
    for (let i = 1; i <= 5; i++) timeline.push([180 + i * 260, () => (setLines(i), play("ui.click", { volume: 0.25, pitch: 1.6 }))]);
    for (let i = 1; i <= 10; i++) timeline.push([1900 + i * 110, () => setLoaded(i)]);
    useTimeline(timeline);

    const consoleLines: Array<[string, string]> = [
        [`> /rollback everthorn --to ${rollback.year}-01-01`, "text-[#7EFC20]"],
        ["[Server] Stopping world…", ""],
        [events ? `[Server] Rewinding ${events.toLocaleString("en-GB")} events` : "[Server] Rewinding the year", ""],
        [`[Server] Target player: ${name}`, "text-[#FFFF55]"],
        ["[Server] Ready.", ""],
    ];

    return (
        <SlideFrame ground="deepslate" shade={0.7}>
            <div className="absolute inset-x-6 top-[72px] font-minecraft-seven text-[13px] leading-[1.75] text-[#bdbdbd]">
                {consoleLines.slice(0, lines).map(([text, tone], i) => (
                    <motion.p key={i} className={tone} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={FAST}>
                        {text}
                        {i === lines - 1 ? <span className="animate-pulse text-[#7EFC20]"> _</span> : null}
                    </motion.p>
                ))}
            </div>

            <div className="absolute inset-x-6 top-[36%] text-center">
                <Stamp delay={1.5}>
                    <p className="font-minecraft-ten text-[64px] leading-[0.95] tracking-wide [text-shadow:5px_5px_0_#000]">ROLLBACK</p>
                </Stamp>
                <PopIn delay={1.75}>
                    <p className="mt-1 font-minecraft-ten text-[88px] leading-[0.95] text-[#E3B341] [text-shadow:5px_5px_0_#000]">{rollback.year}</p>
                </PopIn>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...FAST, delay: 2.1 }}>
                    <Body className="mx-auto mt-5 max-w-[300px]">
                        The world is rewinding to New Year's Day. Everything you did this year is about to load back in.
                    </Body>
                </motion.div>
            </div>

            <div className="absolute inset-x-11 bottom-[150px]">
                <div className="grid grid-cols-10 gap-[3px] border-2 border-[#555] bg-black p-1">
                    {LOADING_COLORS.map((color, i) => (
                        <motion.div
                            key={i}
                            className="aspect-square"
                            initial={false}
                            animate={{
                                backgroundColor: i < loaded ? color : "#151515",
                                scale: i < loaded ? [0.6, 1.1, 1] : 1,
                            }}
                            transition={{ ...POP, delay: 0 }}
                            style={{ boxShadow: i < loaded ? "inset 2px 2px 0 rgba(255,255,255,.25), inset -2px -2px 0 rgba(0,0,0,.35)" : "none" }}
                        />
                    ))}
                </div>
                <p className="mt-2 flex justify-between font-minecraft-seven text-[12px] text-[#9a9a9a]">
                    <span>{loaded >= 10 ? "Terrain loaded" : "Loading terrain"}</span>
                    <span>
                        <CountUp value={100} delay={1.9} duration={1.1} />%
                    </span>
                </p>
            </div>

            <motion.div
                className="absolute inset-x-11 bottom-[72px]"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: loaded >= 10 ? 1 : 0, y: loaded >= 10 ? 0 : 12 }}
                transition={{ ...POP, delay: STAGGER }}
            >
                <McButton className="h-[52px] w-full text-[17px]" onPress={() => play("ui.click")} onClick={onNext}>
                    Begin rollback
                </McButton>
            </motion.div>
        </SlideFrame>
    );
}

export { BootSlide };
