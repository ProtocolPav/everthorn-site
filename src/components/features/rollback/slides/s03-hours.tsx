import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";

import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, Reveal, Stamp, useTimeline } from "../motion-kit.tsx";
import { POP } from "../motion.ts";
import { Body, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** One Minecraft day is 20 real minutes. */
const MC_DAY_SECONDS = 1200;

/**
 * One block for every tier, concrete, in a dark-to-bright colour ramp, so the
 * year reads like a heat map: a quick visit is deep purple, a marathon glows
 * yellow.
 */
const TIERS: Array<{ ground: string; label: string; min: number }> = [
    { ground: "concrete_purple", label: "<1h", min: 1 },
    { ground: "concrete_blue", label: "1h", min: 3600 },
    { ground: "concrete_cyan", label: "2h", min: 7200 },
    { ground: "concrete_lime", label: "4h", min: 14_400 },
    { ground: "concrete_yellow", label: "6h+", min: 21_600 },
];

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function tierFor(seconds: number): number {
    let tier = -1;
    TIERS.forEach((t, i) => {
        if (seconds >= t.min) tier = i;
    });
    return tier;
}

function formatDuration(seconds: number): string {
    // Round once, then split, so 7170 s reads "2h 0m" rather than "1h 60m".
    const minutes = Math.round(seconds / 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
}

function daysIn(year: number, month: number): number {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Slide 3: hours played, drawn as a year of concrete that glows brighter the longer you played. */
function HoursSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { playtime } = rollback.data;
    const hours = playtime.total_seconds / 3600;
    const mcDays = Math.floor(playtime.total_seconds / MC_DAY_SECONDS);
    const year = rollback.year;

    const { months, best, busiest } = useMemo(() => {
        const monthTotals = Array.from({ length: 12 }, () => 0);
        let bestDay = 0;
        const grid = MONTHS.map((_, month) =>
            Array.from({ length: daysIn(year, month) }, (_, d) => {
                const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`;
                const seconds = playtime.daily_seconds[key] ?? 0;
                monthTotals[month] += seconds;
                bestDay = Math.max(bestDay, seconds);
                return tierFor(seconds);
            }),
        );
        const top = monthTotals.indexOf(Math.max(...monthTotals));
        return { months: grid, best: bestDay, busiest: { month: top, seconds: monthTotals[top] } };
    }, [playtime.daily_seconds, year]);

    useTimeline([
        [700, () => play("dig.stone", { volume: 0.35, pitch: 1.2 })],
        [1100, () => play("dig.stone", { volume: 0.35, pitch: 1.35 })],
        [1500, () => play("dig.stone", { volume: 0.35, pitch: 1.5 })],
        [1900, () => play("ui.orb", { volume: 0.5 })],
    ]);

    return (
        <SlideFrame color="#1d1a17">
            <div className="absolute inset-x-6 top-[64px]">
                <Reveal>
                    <Kicker>Time in Everthorn</Kicker>
                </Reveal>
                <Stamp delay={0.1} className="flex items-baseline gap-3">
                    <span className="font-minecraft-ten text-[96px] leading-[0.9] text-[#E3B341] [text-shadow:5px_5px_0_#000]">
                        <CountUp value={hours} delay={0.15} duration={1.6} />
                    </span>
                    <span className="font-minecraft-ten text-[32px] text-[#F4EDDF] [text-shadow:3px_3px_0_#000]">hours</span>
                </Stamp>
                <Reveal delay={0.35}>
                    <Body className="mt-2">
                        That's <b className="text-[#FFFF55]">{mcDays.toLocaleString("en-GB")} Minecraft days</b>. You watched{" "}
                        {mcDays.toLocaleString("en-GB")} sunrises over Everthorn
                        {playtime.night_share > 0.5 ? ", and slept through very few." : "."}
                    </Body>
                </Reveal>
            </div>

            <div data-slot="hours-grid" className="absolute inset-x-4 top-[44%]">
                <p className="mb-2 flex justify-between font-minecraft-seven text-[11px] text-[#9a9a9a]">
                    <span>Your {year}, one block per day</span>
                    {best ? <span>Best: {formatDuration(best)}</span> : null}
                </p>
                <div className="flex flex-col gap-[2px]">
                    {months.map((days, month) => (
                        <div key={month} className="flex items-center gap-[2px]">
                            <span className="w-3 shrink-0 font-minecraft-seven text-[9px] text-[#8a8a8a]">{MONTHS[month]}</span>
                            <div className="grid flex-1 gap-[2px]" style={{ gridTemplateColumns: "repeat(31, minmax(0, 1fr))" }}>
                                {days.map((tier, d) => {
                                    const src = tier >= 0 ? mcGround(TIERS[tier].ground) : null;
                                    return (
                                        <motion.div
                                            key={d}
                                            className="aspect-square bg-[#141210]"
                                            style={
                                                src
                                                    ? { backgroundImage: `url(${src})`, backgroundSize: "100% 100%", imageRendering: "pixelated" }
                                                    : undefined
                                            }
                                            initial={reduced ? false : { opacity: 0, scale: 0.3 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ ...POP, delay: 0.5 + month * 0.09 + d * 0.006 }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-y-1 font-minecraft-seven text-[10px] text-[#9a9a9a]">
                    {TIERS.map((tier) => (
                        <span key={tier.ground} className="flex items-center gap-1">
                            <span
                                className="inline-block size-[10px]"
                                style={{ backgroundImage: `url(${mcGround(tier.ground) ?? ""})`, backgroundSize: "100% 100%", imageRendering: "pixelated" }}
                            />
                            {tier.label}
                        </span>
                    ))}
                </div>
            </div>

            <Reveal delay={1.9} className="absolute inset-x-6 bottom-[56px]">
                <Body className="text-[14px]">
                    {busiest.seconds > 0 ? (
                        <>
                            Busiest month: <b className="text-[#FFFF55]">{MONTH_NAMES[busiest.month]}</b>, {Math.round(busiest.seconds / 3600)} hours.{" "}
                        </>
                    ) : null}
                    You played on {playtime.days_played} days
                    {playtime.percentile >= 0.5 ? `, more than ${Math.floor(playtime.percentile * 100)}% of Everthorn.` : "."}
                </Body>
            </Reveal>
        </SlideFrame>
    );
}

export { HoursSlide };
