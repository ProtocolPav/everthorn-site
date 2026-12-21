import { motion, useReducedMotion } from "motion/react";

import { McButton, mcName } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, Reveal, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, THUD } from "../motion.ts";
import { SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** Vanilla-style death messages for the causes NexusCore records. */
const DEATH_MESSAGES: Record<string, string> = {
    fall: "hit the ground too hard",
    lava: "tried to swim in lava",
    fire: "went up in flames",
    fire_tick: "burned to death",
    drowning: "drowned",
    suffocation: "suffocated in a wall",
    starve: "starved to death",
    void: "fell out of the world",
    lightning: "was struck by lightning",
    magic: "was killed by magic",
    wither: "withered away",
    freezing: "froze to death",
    contact: "was pricked to death",
    entity_explosion: "blew up",
    block_explosion: "blew up",
    fly_into_wall: "experienced kinetic energy",
    anvil: "was squashed by a falling anvil",
    stalactite: "was skewered by a falling stalactite",
    stalagmite: "was impaled on a stalagmite",
};

function deathMessage(name: string, cause: string): string {
    const bare = cause.replace(/^minecraft:/, "");
    if (DEATH_MESSAGES[bare]) return `${name} ${DEATH_MESSAGES[bare]}`;
    if (bare === "creeper") return `${name} was blown up by Creeper`;
    if (bare === "skeleton" || bare === "stray" || bare === "bogged") return `${name} was shot by ${mcName(bare)}`;
    return `${name} was slain by ${mcName(bare)}`;
}

function formatDay(date: string): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** Slide 10: the real death screen. The only way on is to respawn. */
function DiedSlide({ rollback, onNext, play }: SlideProps) {
    const reduced = useReducedMotion();
    const deaths = rollback.data.deaths;
    const name = rollback.gamertag ?? "You";
    const causes = deaths.causes.filter((entry) => entry.count > 0).slice(0, 5);
    const stone = mcGround("stone");
    const nemesis = deaths.nemesis;

    useTimeline([
        [150, () => play("note.bass", { pitch: 0.5, volume: 0.7 })],
        [600, () => play("note.bd", { volume: 0.6 })],
    ]);

    return (
        <SlideFrame color="#300" className="text-white" data-slot="rollback-died">
            <div
                aria-hidden
                className="absolute inset-0"
                style={{ backgroundImage: stone ? `url(${stone})` : undefined, backgroundSize: "64px 64px", imageRendering: "pixelated", filter: "blur(3px) saturate(.6)" }}
            />
            <motion.div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-b from-[rgba(80,0,0,.55)] to-[rgba(170,0,0,.75)]"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
            />

            <div className="absolute inset-x-0 top-[13%] text-center">
                <motion.h2
                    className="font-minecraft-seven text-[clamp(40px,13cqw,52px)] [text-shadow:4px_4px_0_#3f0000]"
                    initial={reduced ? false : { scale: 2.2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ ...THUD, delay: 0.5 }}
                >
                    {deaths.deaths > 0 ? "You Died!" : "You Survived!"}
                </motion.h2>
                <Reveal delay={0.9}>
                    <p className="mt-4 font-minecraft-seven text-[18px] [text-shadow:2px_2px_0_#3f0000]">
                        Score: <CountUp value={deaths.deaths} delay={0.9} duration={0.9} className="text-[#FFFF55]" />
                    </p>
                    <p className="mt-2 font-minecraft-seven text-[13px] text-[#ffd0d0]">
                        {deaths.deaths === 0
                            ? `Not a single death in ${rollback.year}. Unheard of.`
                            : deaths.deaths === 1
                              ? "Just once this year."
                              : `That's ${deaths.deaths.toLocaleString("en-GB")} times this year.`}
                    </p>
                </Reveal>
            </div>

            <div className="absolute inset-x-5 top-[34%] flex flex-col gap-1 font-minecraft-seven text-[12.5px]">
                {causes.map((entry, i) => (
                    <motion.div
                        key={entry.cause}
                        className="flex justify-between gap-2.5 bg-black/45 px-2.5 py-[clamp(4px,0.9cqh,7px)]"
                        initial={reduced ? false : { x: -30, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ ...POP, delay: stagger(i, 1.2) }}
                    >
                        <span className="min-w-0 truncate">{deathMessage(name, entry.cause)}</span>
                        <span className="shrink-0 text-[#FFFF55]">×{entry.count}</span>
                    </motion.div>
                ))}
            </div>

            {deaths.worst_day || nemesis ? (
                <Reveal delay={1.7} className="absolute inset-x-5 top-[62%]">
                    <div className="border-2 border-white/20 bg-black/35 px-3.5 py-3 font-minecraft-seven text-[13px] leading-[1.55] text-[#ffe3e3]">
                        {deaths.worst_day ? (
                            <>
                                Worst day: <span className="text-white">{formatDay(deaths.worst_day.date)}</span>, {deaths.worst_day.count} deaths.{" "}
                            </>
                        ) : null}
                        {nemesis ? (
                            <>
                                Most common end: <span className="text-white">{mcName(nemesis.cause.replace(/^minecraft:/, ""))}</span>. We don't talk about it.
                            </>
                        ) : null}
                    </div>
                </Reveal>
            ) : null}

            <motion.div
                className="absolute inset-x-11 bottom-[64px]"
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: 2.1 }}
            >
                <McButton
                    className="h-[52px] w-full text-[17px]"
                    onPress={() => play("ui.click")}
                    onClick={onNext}
                >
                    Respawn
                </McButton>
            </motion.div>
        </SlideFrame>
    );
}

export { DiedSlide };
