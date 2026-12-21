import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import type { CrewMateOut } from "@/components/features/rollback/types";

import { CountUp, PopIn, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { PatternToast } from "./s13-advancements.tsx";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const HEAD_URL = "https://persona-secondary.franchise.minecraft-services.net/api/v1.0/profile/xuid";

/** Warm, readable backgrounds for the initials blocks, picked by name. */
const HEAD_COLORS = ["#8E1E1E", "#2D5BA8", "#5B2C83", "#7F5604", "#3f6b2a", "#1f6f6f", "#6b3a1f"];

function hash(text: string): number {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return Math.abs(h);
}

function hours(seconds: number): number {
    return Math.round(seconds / 3600);
}

/** A player's face: their real head when we have their xuid, else an initials block. */
function PlayerHead({ name, xuid, size = 28 }: { name: string; xuid?: string | null; size?: number }) {
    const [failed, setFailed] = useState(false);
    if (xuid && !failed) {
        return (
            <img
                src={`${HEAD_URL}/${xuid}/image/head`}
                alt=""
                width={size}
                height={size}
                draggable={false}
                onError={() => setFailed(true)}
                className="shrink-0 [image-rendering:pixelated]"
            />
        );
    }
    return (
        <span
            aria-hidden
            className="grid shrink-0 place-items-center font-minecraft-ten text-white [text-shadow:1px_1px_0_#000]"
            style={{
                width: size,
                height: size,
                fontSize: size * 0.5,
                backgroundColor: HEAD_COLORS[hash(name) % HEAD_COLORS.length],
                boxShadow: "inset 2px 2px 0 rgba(255,255,255,.2), inset -2px -2px 0 rgba(0,0,0,.35)",
            }}
        >
            {name.charAt(0).toUpperCase()}
        </span>
    );
}

function mateName(mate: CrewMateOut): string {
    return mate.gamertag ?? `Player #${mate.thorny_id}`;
}

/** Slide 14: your crew as the in-game Tab list, with your duo up top. */
function CrewSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { crew } = rollback.data;
    const me = rollback.gamertag ?? "You";
    const duo = crew.duo ?? crew.crew[0] ?? null;
    const rows = crew.crew.slice(0, 8);
    const rowsStart = 1.25;

    useTimeline([
        [550, () => play("ui.pop", { pitch: 0.9 })],
        [800, () => play("ui.pop", { pitch: 1.2 })],
        ...rows.map((_, i): [number, () => void] => [(rowsStart + stagger(i)) * 1000, () => play("ui.click", { volume: 0.2, pitch: 1.4 + i * 0.05 })]),
    ]);

    if (!duo) {
        return (
            <SlideFrame ground="planks_spruce" shade={0.85} data-slot="slide-crew">
                <div className="absolute inset-x-6 top-[30%]">
                    <Kicker>Your crew</Kicker>
                    <Headline className="mt-2">A lone wanderer</Headline>
                    <Body className="mt-3">You mostly played solo this year. Everthorn is always looking for new neighbours.</Body>
                </div>
            </SlideFrame>
        );
    }

    return (
        <SlideFrame ground="planks_spruce" shade={0.85} data-slot="slide-crew">
            <div className="absolute inset-x-6 top-[10%]">
                <Reveal>
                    <Kicker>Your crew</Kicker>
                </Reveal>
                <Stamp delay={0.1} className="mt-2">
                    <Headline>You were never really alone</Headline>
                </Stamp>
            </div>

            {/* Duo card: two heads bump together. */}
            <div className="absolute inset-x-6 top-[29%] flex items-center gap-4 border-2 border-[#E3B341] bg-black/45 p-3">
                <div className="flex shrink-0 items-center">
                    <motion.div
                        initial={reduced ? false : { x: -40, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ ...SNAP, delay: 0.5 }}
                    >
                        <PlayerHead name={me} xuid={rollback.xuid} size={44} />
                    </motion.div>
                    <motion.div
                        className="-ml-1"
                        initial={reduced ? false : { x: 40, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ ...SNAP, delay: 0.75 }}
                    >
                        <PlayerHead name={mateName(duo)} xuid={duo.xuid} size={44} />
                    </motion.div>
                </div>
                <div className="min-w-0">
                    <p className="font-minecraft-seven text-[11px] tracking-wide text-[#E3B341] uppercase">Your duo of the year</p>
                    <p className="truncate font-minecraft-ten text-[20px] text-[#F4EDDF]">You + {mateName(duo)}</p>
                    <p className="font-minecraft-seven text-[13px] text-[#e4dccb]">
                        <CountUp value={hours(duo.overlap_seconds)} delay={0.9} duration={0.9} /> hours together
                    </p>
                </div>
            </div>

            {/* The Tab list. */}
            <motion.div
                data-slot="tab-list"
                className="absolute inset-x-6 top-[47%] bg-black/55 px-1 pt-1 pb-1.5 font-minecraft-seven"
                initial={reduced ? false : { opacity: 0, scaleY: 0.4 }}
                animate={{ opacity: 1, scaleY: 1 }}
                style={{ transformOrigin: "top" }}
                transition={{ ...POP, delay: 1.1 }}
            >
                <p className="py-1 text-center text-[12px] text-[#FFFF55]">Everthorn · players you saw most</p>
                {rows.map((mate, i) => {
                    const isDuo = mate.thorny_id === duo.thorny_id;
                    return (
                        <motion.div
                            key={mate.thorny_id}
                            className="mt-[2px] flex items-center gap-2 px-1.5 py-[3px]"
                            style={{ backgroundColor: isDuo ? "rgba(227,179,65,.28)" : "rgba(255,255,255,.08)" }}
                            initial={reduced ? false : { opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ ...SNAP, delay: rowsStart + stagger(i) }}
                        >
                            <PlayerHead name={mateName(mate)} xuid={mate.xuid} size={18} />
                            <span className={isDuo ? "flex-1 truncate text-[14px] text-[#FFFF55]" : "flex-1 truncate text-[14px] text-white"}>
                                {mateName(mate)}
                            </span>
                            <span className="text-[12px] text-[#7EFC20] tabular-nums">{hours(mate.overlap_seconds)} h</span>
                        </motion.div>
                    );
                })}
            </motion.div>

            <PopIn delay={rowsStart + stagger(rows.length) + 0.2} className="absolute inset-x-6 bottom-[16%]">
                <Body className="text-[13px] text-[#bdb3a0]">Hours online at the same time as you.</Body>
            </PopIn>

            <PatternToast base={rollback.banner.base} layers={rollback.banner.layers} slot="bordure" delay={rowsStart + stagger(rows.length) + 0.5} />
        </SlideFrame>
    );
}

export { CrewSlide, PlayerHead };
