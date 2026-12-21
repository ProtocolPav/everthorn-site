import { motion, useReducedMotion } from "motion/react";

import { McMobFace, mcName } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, PopIn, Reveal, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { PlayerHead } from "./s14-crew.tsx";
import { Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const MOB_SOUNDS: Record<string, string> = {
    "minecraft:zombie": "mob.zombie",
    "minecraft:skeleton": "mob.skeleton",
    "minecraft:creeper": "mob.creeper",
    "minecraft:spider": "mob.spider",
    "minecraft:enderman": "mob.enderman",
    "minecraft:ghast": "mob.ghast",
};

/** Slide 9: the bestiary, with your nemesis on top and a card per mob. */
function BestiarySlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { bestiary, deaths } = rollback.data;
    const mobs = bestiary.mobs.filter((entry) => entry.count > 0);
    // The nemesis is whoever killed you most: another player, or a mob. With no deaths to a
    // mob or player, it's the mob you killed most.
    const killer = deaths.nemesis?.xuid || deaths.nemesis?.cause.startsWith("minecraft:") ? deaths.nemesis : null;
    const rival = killer?.xuid ? killer : null;
    const nemesisId = rival ? rival.cause : (killer?.cause ?? mobs[0]?.mob);
    const nemesisKills = rival ? 0 : (mobs.find((entry) => entry.mob === nemesisId)?.count ?? 0);
    const nemesisDeaths = killer && killer.cause === nemesisId ? killer.count : 0;
    const cards = mobs.filter((entry) => entry.mob !== nemesisId).slice(0, 6);
    const moss = mcGround("grass_top");

    useTimeline([[500, () => nemesisId && play(rival ? "ui.pop" : (MOB_SOUNDS[nemesisId] ?? "mob.zombie"), { volume: 0.5 })]]);

    return (
        <SlideFrame color="#0b120a" data-slot="rollback-bestiary">
            <div
                aria-hidden
                className="absolute inset-0"
                style={{ backgroundImage: moss ? `url(${moss})` : undefined, backgroundSize: "64px 64px", imageRendering: "pixelated", filter: "hue-rotate(-10deg) saturate(.6)" }}
            />
            <div aria-hidden className="absolute inset-0 bg-[rgba(8,12,8,.78)]" />

            <div className="absolute inset-x-5 top-[60px] bottom-[52px] flex flex-col gap-[clamp(12px,2.4cqh,20px)]">
                <div className="px-1">
                    <Reveal>
                        <Kicker className="text-[14px] text-[#8fe07a] normal-case">The Bestiary</Kicker>
                    </Reveal>
                    <h2 className="mt-1.5 font-minecraft-ten text-[clamp(32px,11cqw,44px)] leading-none [text-shadow:4px_4px_0_#000]">
                        <CountUp value={bestiary.kills} duration={1.2} /> {bestiary.kills === 1 ? "mob" : "mobs"} fell to you
                    </h2>
                </div>

                {nemesisId ? (
                    <motion.div
                        className="flex shrink-0 items-center gap-4 border-[3px] border-black bg-[#2a3d22] p-4 shadow-[inset_3px_3px_0_#4f6e40,inset_-3px_-3px_0_#16220f,6px_6px_0_#000]"
                        initial={reduced ? false : { x: -60, opacity: 0, rotate: -2 }}
                        animate={{ x: 0, opacity: 1, rotate: 0 }}
                        transition={{ ...SNAP, delay: 0.4 }}
                    >
                        <motion.div
                            className="shrink-0 border-[3px] border-black"
                            initial={reduced ? false : { scale: 1.6 }}
                            animate={{ scale: 1 }}
                            transition={{ ...POP, delay: 0.55 }}
                        >
                            {rival ? (
                                <PlayerHead name={rival.cause} xuid={rival.xuid} size={80} />
                            ) : (
                                <McMobFace mob={nemesisId} size={80} className="block" />
                            )}
                        </motion.div>
                        <div className="min-w-0">
                            <p className="font-minecraft-seven text-[12px] text-[#b8e0a8]">Your nemesis</p>
                            <p className="mt-0.5 truncate font-minecraft-ten text-[30px] leading-none">{rival ? rival.cause : mcName(nemesisId)}</p>
                            {nemesisKills > 0 ? (
                                <p className="mt-1.5 font-minecraft-seven text-[14px] text-white">{nemesisKills.toLocaleString("en-GB")} kills</p>
                            ) : null}
                            {nemesisDeaths > 0 ? (
                                <p className="mt-0.5 font-minecraft-seven text-[12px] text-[#b8e0a8]">
                                    And {nemesisDeaths} of your deaths. It's personal.
                                </p>
                            ) : null}
                        </div>
                    </motion.div>
                ) : null}

                <div className="grid shrink-0 grid-cols-3 gap-2.5 [perspective:600px]">
                    {cards.map((entry, i) => (
                        <motion.div
                            key={entry.mob}
                            className="flex flex-col items-center gap-1 border-[3px] border-black bg-[#c6c6c6] px-2 py-[clamp(6px,1.2cqh,10px)] text-[#2b2b2b] shadow-[inset_2px_2px_0_#fff,inset_-2px_-2px_0_#555]"
                            initial={reduced ? false : { rotateY: 90, opacity: 0 }}
                            animate={{ rotateY: 0, opacity: 1 }}
                            transition={{ ...SNAP, delay: stagger(i, 0.9) * 1.5 }}
                        >
                            <McMobFace mob={entry.mob} size={48} className="border-2 border-black" />
                            <p className="w-full truncate text-center font-minecraft-seven text-[12px]">{mcName(entry.mob)}</p>
                            <p className="font-minecraft-ten text-[20px] leading-none">{entry.count.toLocaleString("en-GB")}</p>
                        </motion.div>
                    ))}
                </div>

                {bestiary.rarest_kill ? (
                    <PopIn delay={1.9} className="mt-auto shrink-0">
                        <div className="border-2 border-[#5000FF] bg-black/60 px-3.5 py-3 font-minecraft-seven">
                            <p className="text-[12px] text-[#d1b3ff]">Rarest kill</p>
                            <p className="mt-0.5 text-[15px] text-white">{mcName(bestiary.rarest_kill.mob)}</p>
                            <p className="mt-0.5 text-[12px] text-[#aaa]">
                                {bestiary.rarest_kill.players <= 1
                                    ? `Nobody else did this in ${rollback.year}.`
                                    : `Only ${bestiary.rarest_kill.players} players did this in ${rollback.year}.`}
                            </p>
                        </div>
                    </PopIn>
                ) : null}
            </div>
        </SlideFrame>
    );
}

export { BestiarySlide };
