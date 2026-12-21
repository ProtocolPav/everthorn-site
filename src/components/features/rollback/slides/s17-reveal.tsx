import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { McBanner } from "@/components/features/rollback/mc/index.ts";
import { dyeHex, mcExtra } from "@/components/features/rollback/lib/mc-assets.ts";

import { PopIn, Reveal, Stamp, seeded, useTimeline } from "../motion-kit.tsx";
import { BASE, POP, THUD, blocky } from "../motion.ts";
import { Body, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

interface Burst {
    x: number;
    y: number;
    at: number;
}

/** Where the fireworks go off, as fractions of the frame, and when (s). */
const BURSTS: Burst[] = [
    { x: 0.5, y: 0.2, at: 1.55 },
    { x: 0.2, y: 0.3, at: 1.9 },
    { x: 0.8, y: 0.27, at: 2.15 },
    { x: 0.32, y: 0.12, at: 3.4 },
    { x: 0.7, y: 0.14, at: 3.7 },
];

const SPARKS_PER_BURST = 22;

interface SparkProps {
    burst: Burst;
    angle: number;
    distance: number;
    color: string;
    size: number;
}

/** One square spark flying out of a firework, falling as it fades. */
function Spark({ burst, angle, distance, color, size }: SparkProps) {
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    return (
        <motion.div
            aria-hidden
            className="absolute"
            style={{
                left: `${burst.x * 100}%`,
                top: `${burst.y * 100}%`,
                width: size,
                height: size,
                backgroundColor: color,
                boxShadow: `0 0 ${size * 2}px ${color}`,
            }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 1 }}
            animate={{ x: [0, dx * 0.85, dx], y: [0, dy * 0.85, dy + 46], opacity: [1, 1, 0], scale: [1, 1, 0.4] }}
            transition={{ duration: 1.5, delay: burst.at, times: [0, 0.35, 1], ease: "easeOut" }}
        />
    );
}

/** A firework rocket climbing to its burst point. */
function Rocket({ burst }: { burst: Burst }) {
    const src = mcExtra("fireworks");
    if (!src) return null;
    return (
        <motion.img
            aria-hidden
            src={src}
            alt=""
            className="absolute size-6 -translate-x-1/2 [image-rendering:pixelated]"
            style={{ left: `${burst.x * 100}%` }}
            initial={{ top: "105%", opacity: 0, rotate: -45 }}
            animate={{ top: `${burst.y * 100}%`, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.55, delay: burst.at - 0.55, ease: [0.3, 0.8, 0.5, 1], times: [0, 0.1, 0.9, 1] }}
        />
    );
}

function Fireworks({ colors, seed }: { colors: string[]; seed: number }) {
    const sparks = useMemo(() => {
        const random = seeded(seed);
        return BURSTS.flatMap((burst, b) =>
            Array.from({ length: SPARKS_PER_BURST }, (_, i) => ({
                key: `${b}-${i}`,
                burst,
                angle: (i / SPARKS_PER_BURST) * Math.PI * 2 + random() * 0.3,
                distance: 55 + random() * 65,
                color: colors[(b + i) % colors.length],
                size: random() > 0.7 ? 6 : 4,
            })),
        );
    }, [colors, seed]);

    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
            {BURSTS.map((burst, i) => (
                <Rocket key={i} burst={burst} />
            ))}
            {sparks.map(({ key, ...spark }) => (
                <Spark key={key} {...spark} />
            ))}
            {/* The flash of each burst. */}
            {BURSTS.map((burst, i) => (
                <motion.div
                    key={`flash-${i}`}
                    className="absolute size-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                        left: `${burst.x * 100}%`,
                        top: `${burst.y * 100}%`,
                        background: `radial-gradient(circle, ${colors[i % colors.length]}88, transparent 65%)`,
                    }}
                    initial={{ opacity: 0, scale: 0.3 }}
                    animate={{ opacity: [0, 1, 0], scale: [0.3, 1.2, 1.4] }}
                    transition={{ duration: 0.7, delay: burst.at, ease: "easeOut" }}
                />
            ))}
        </div>
    );
}

function rarityLine(rarity: number, players: number, name: string): string {
    const plural = name.replace(/^The /, "");
    if (rarity <= 1) return `The only ${plural} in Everthorn`;
    return `1 of ${rarity} ${plural}s in Everthorn${players ? ` · ${players} players` : ""}`;
}

/**
 * Slide 17: the big reveal. The world goes dark, the banner drops and
 * unfurls, fireworks go off and the title stamps in.
 */
function RevealSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { banner, title } = rollback;
    const [lit, setLit] = useState(false);
    const name = rollback.gamertag ?? "Traveller";

    const colors = useMemo(() => {
        const dyes = [banner.base, ...banner.layers.map((layer) => layer.color)].map((dye) => dyeHex(dye));
        return [...new Set(["#FFFF55", "#E3B341", ...dyes])];
    }, [banner]);

    useTimeline([
        [450, () => play("block.anvil", { volume: 0.35, pitch: 0.7 })],
        [1000, () => play("firework.launch", { volume: 0.6 })],
        [1550, () => (setLit(true), play("firework.large_blast", { volume: 0.7 }))],
        [1900, () => play("firework.blast", { volume: 0.5, pitch: 1.1 })],
        [2150, () => play("firework.blast", { volume: 0.5, pitch: 0.9 })],
        [2500, () => play("ui.levelup", { volume: 0.7 })],
        [2900, () => play("firework.twinkle", { volume: 0.5 })],
        [3700, () => play("firework.twinkle", { volume: 0.4, pitch: 1.2 })],
    ]);

    const percentile = Math.round((1 - title.percentile) * 100);

    return (
        <SlideFrame color="#07060a">
            {/* Light rays that switch on with the first firework. */}
            <motion.div
                aria-hidden
                className="absolute top-[30%] left-1/2 size-[180%] -translate-x-1/2 -translate-y-1/2"
                style={{
                    background:
                        "repeating-conic-gradient(from 0deg, rgba(227,179,65,0.16) 0deg 9deg, transparent 9deg 24deg)",
                    maskImage: "radial-gradient(circle, black 15%, transparent 60%)",
                    WebkitMaskImage: "radial-gradient(circle, black 15%, transparent 60%)",
                }}
                initial={{ opacity: 0, rotate: 0 }}
                animate={{ opacity: lit ? 1 : 0, rotate: reduced ? 0 : 360 }}
                transition={{ opacity: { duration: 0.6 }, rotate: { duration: 60, ease: "linear", repeat: Infinity } }}
            />
            <motion.div
                aria-hidden
                className="absolute inset-0"
                style={{ background: "radial-gradient(ellipse at 50% 28%, rgba(227,179,65,0.35), transparent 55%)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: lit ? 1 : 0 }}
                transition={BASE}
            />

            {reduced ? null : <Fireworks colors={colors} seed={rollback.thorny_id} />}

            <Reveal delay={0.2} className="absolute inset-x-0 top-[64px] text-center">
                <Kicker className="text-[#E3B341]">
                    Your {rollback.year} Sigil{banner.name ? ` · ${banner.name}` : ""}
                </Kicker>
            </Reveal>

            {/* The banner: drops on its pole, then unfurls in blocky steps. */}
            <motion.div
                className="absolute top-[13%] left-1/2 z-20 -translate-x-1/2"
                initial={reduced ? { opacity: 0 } : { y: -420 }}
                animate={reduced ? { opacity: 1 } : { y: 0 }}
                transition={reduced ? BASE : { ...THUD, delay: 0.35 }}
            >
                <div className="mx-auto h-[6px] w-[150px] bg-[#6b4a2b] shadow-[0_2px_0_#3b2716]" />
                <motion.div
                    className="mx-auto w-fit drop-shadow-[0_12px_30px_rgba(227,179,65,0.35)]"
                    initial={reduced ? false : { clipPath: "inset(0 0 100% 0)" }}
                    animate={{ clipPath: "inset(0 0 0% 0)" }}
                    transition={{ duration: 0.9, delay: 0.75, ease: blocky(16) }}
                >
                    <motion.div
                        animate={reduced || !lit ? {} : { rotate: [0, 1.2, -0.8, 0], skewY: [0, 0.6, -0.4, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        style={{ transformOrigin: "top center" }}
                    >
                        <McBanner banner={banner} width={128} />
                    </motion.div>
                </motion.div>
            </motion.div>

            <div className="absolute inset-x-6 top-[56%] z-20 text-center">
                <Reveal delay={2.0}>
                    <p className="font-minecraft-seven text-[15px] text-[#d8cfbd]">{name}, you are</p>
                </Reveal>
                <Stamp delay={2.3}>
                    <h2 className="mt-1 font-minecraft-ten text-[42px] leading-[0.95] text-[#FFFF55] [text-shadow:4px_4px_0_#3f2a00]">
                        {title.name}
                    </h2>
                </Stamp>
                <Reveal delay={2.8}>
                    <Body className="mx-auto mt-3 max-w-[310px] text-[14px]">{title.reason}</Body>
                </Reveal>
            </div>

            <div className="absolute inset-x-6 bottom-[64px] z-20 flex flex-col items-center gap-2">
                {title.key === "fresh_spawn" ? null : (
                    <PopIn delay={3.3}>
                        <div className="border-2 border-[#E3B341] bg-[#3a2a08]/80 px-3 py-1.5 text-center shadow-[3px_3px_0_#000]">
                            <p className="font-minecraft-seven text-[11px] tracking-wider text-[#E3B341] uppercase">
                                {title.rarity <= 5 ? "Rare title" : "Your title"}
                            </p>
                            <p className="font-minecraft-seven text-[14px] text-[#fff8ea]">
                                {rarityLine(title.rarity, title.players, title.name)}
                            </p>
                        </div>
                    </PopIn>
                )}
                {percentile > 0 && percentile <= 50 ? (
                    <motion.p
                        className="font-minecraft-seven text-[12px] text-[#a89c88]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ ...POP, delay: 3.7 }}
                    >
                        Top {percentile}% of Everthorn for this
                    </motion.p>
                ) : null}
            </div>
        </SlideFrame>
    );
}

export { RevealSlide };
