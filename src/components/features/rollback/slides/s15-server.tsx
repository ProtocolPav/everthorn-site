import { motion, useReducedMotion } from "motion/react";

import { McItemIcon, McMobFace, mcName } from "@/components/features/rollback/mc/index.ts";
import { mcMobFace } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, PopIn, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const CAUSE_NAMES: Record<string, string> = {
    fall: "Falling",
    lava: "Lava",
    fire: "Fire",
    fire_tick: "Burning",
    drowning: "Drowning",
    suffocation: "Suffocation",
    void: "The Void",
    starve: "Starvation",
    magic: "Magic",
    explosion: "Explosions",
    entity_explosion: "Explosions",
    freezing: "Freezing",
};

function causeName(cause: string): string {
    const bare = cause.replace(/^minecraft:/, "");
    return CAUSE_NAMES[bare] ?? mcName(bare);
}

function formatDate(date: string): string {
    return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

function compact(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 10_000) return `${Math.round(value / 1000)}k`;
    return Math.round(value).toLocaleString("en-GB");
}

function percent(part: number, whole: number): string {
    if (whole <= 0) return "0%";
    const p = (part / whole) * 100;
    return p >= 1 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`;
}

/** Slide 15: the whole server's year, with your share of it. */
function ServerSlide({ rollback, server, play }: SlideProps) {
    const reduced = useReducedMotion();

    useTimeline([
        [400, () => play("firework.launch", { volume: 0.4 })],
        ...Array.from({ length: 6 }, (_, i): [number, () => void] => [700 + i * 120, () => play("ui.pop", { pitch: 0.9 + i * 0.08, volume: 0.5 })]),
        [1700, () => play("ui.orb", { volume: 0.5 })],
    ]);

    if (!server) {
        return (
            <SlideFrame ground="stone" shade={0.85} data-slot="slide-server">
                <div className="absolute inset-x-6 top-[34%] text-center">
                    <Kicker>Meanwhile, in Everthorn</Kicker>
                    <Headline className="mt-2">The server's year</Headline>
                    <motion.p
                        className="mt-5 font-minecraft-seven text-[14px] text-[#bdb3a0]"
                        animate={reduced ? undefined : { opacity: [0.4, 1, 0.4] }}
                        transition={{ duration: 1.4, repeat: Infinity }}
                    >
                        Still counting everyone's blocks…
                    </motion.p>
                </div>
            </SlideFrame>
        );
    }

    const { totals } = server;
    const mine = rollback.data;
    const tiles: Array<{ value: number; label: string; icon: string }> = [
        { value: totals.playtime_seconds / 3600, label: "hours played", icon: "minecraft:clock" },
        { value: totals.blocks_mined, label: "blocks mined", icon: "minecraft:diamond_pickaxe" },
        { value: totals.blocks_placed, label: "blocks placed", icon: "minecraft:bricks" },
        { value: totals.kills, label: "mobs slain", icon: "minecraft:iron_sword" },
        { value: totals.deaths, label: "deaths", icon: "minecraft:skeleton_skull" },
        { value: totals.quests_completed, label: "quests done", icon: "minecraft:writable_book" },
    ];
    const deathCause = server.top_death_cause;
    const deathIsMob = deathCause ? mcMobFace(deathCause.cause.includes(":") ? deathCause.cause : `minecraft:${deathCause.cause}`) : null;

    return (
        <SlideFrame ground="stone" shade={0.85} data-slot="slide-server">
            <div className="absolute inset-x-6 top-[10%]">
                <Reveal>
                    <Kicker>Meanwhile, in Everthorn</Kicker>
                </Reveal>
                <Stamp delay={0.1} className="mt-2">
                    <Headline>The server's year</Headline>
                </Stamp>
                <Reveal delay={0.3} className="mt-2">
                    <Body>
                        <span className="text-[#E3B341]">{server.players.toLocaleString("en-GB")}</span> players brought Everthorn to life.
                    </Body>
                </Reveal>
            </div>

            <div className="absolute inset-x-5 top-[30%] grid grid-cols-2 gap-2">
                {tiles.map((tile, i) => (
                    <PopIn key={tile.label} delay={0.7 + stagger(i * 2)}>
                        <div className="flex items-center gap-2.5 border-2 border-black bg-[#3a3a3a]/85 px-2.5 py-2 shadow-[inset_2px_2px_0_rgba(255,255,255,.15),inset_-2px_-2px_0_rgba(0,0,0,.4)]">
                            <McItemIcon item={tile.icon} size={26} />
                            <div className="min-w-0">
                                <p className="font-minecraft-ten text-[20px] leading-none text-[#F4EDDF] [text-shadow:2px_2px_0_#000]">
                                    <CountUp value={tile.value} delay={0.75 + stagger(i * 2)} duration={1.1} format={compact} />
                                </p>
                                <p className="truncate font-minecraft-seven text-[11px] text-[#bdb3a0]">{tile.label}</p>
                            </div>
                        </div>
                    </PopIn>
                ))}
            </div>

            <motion.div
                className="absolute inset-x-6 top-[64%] flex flex-col gap-1.5 font-minecraft-seven text-[13px] text-[#e4dccb]"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: 1.5 }}
            >
                {server.busiest_day ? (
                    <p>
                        Busiest day: <span className="text-[#FFFF55]">{formatDate(server.busiest_day.date)}</span>, with {server.busiest_day.players} players online.
                    </p>
                ) : null}
                {deathCause ? (
                    <p className="flex items-center gap-1.5">
                        {deathIsMob ? <McMobFace mob={deathCause.cause} size={16} /> : null}
                        <span>
                            Top killer: <span className="text-[#FF5555]">{causeName(deathCause.cause)}</span>, {deathCause.count.toLocaleString("en-GB")} times.
                        </span>
                    </p>
                ) : null}
            </motion.div>

            {/* Your slice of it all. */}
            <motion.div
                className="absolute inset-x-6 bottom-[7%] border-t-2 border-white/15 pt-3"
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: 1.7 }}
            >
                <p className="font-minecraft-seven text-[11px] tracking-wide text-[#E3B341] uppercase">Your slice of it</p>
                <p className="mt-1 font-minecraft-seven text-[13px] leading-[1.6] text-[#F4EDDF]">
                    {percent(mine.playtime.total_seconds, totals.playtime_seconds)} of all playtime ·{" "}
                    {percent(mine.mining.blocks_mined, totals.blocks_mined)} of all mining ·{" "}
                    {percent(mine.building.blocks_placed, totals.blocks_placed)} of all building
                </p>
            </motion.div>
        </SlideFrame>
    );
}

export { ServerSlide };
