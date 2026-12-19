import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { McBanner, McToast } from "@/components/common/mc/index.ts";
import { mcExtra } from "@/lib/mc-assets.ts";

import { PopIn, Reveal, Stamp, useTimeline } from "../motion-kit.tsx";
import { POP, blocky } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** Moves UTC hour buckets into the viewer's local time. offsetMinutes is getTimezoneOffset(). */
function toLocalHours(utc: number[], offsetMinutes: number): number[] {
    const shift = Math.round(-offsetMinutes / 60);
    const local = Array.from({ length: 24 }, () => 0);
    utc.forEach((seconds, hour) => {
        local[(((hour + shift) % 24) + 24) % 24] += seconds;
    });
    return local;
}

function hourLabel(hour: number): string {
    if (hour === 0) return "midnight";
    if (hour === 12) return "noon";
    return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

function flavour(hour: number, nightShare: number): string {
    const night = `${Math.round(nightShare * 100)}% of your playtime was after dark.`;
    if (hour >= 0 && hour < 5) return `${night} The phantoms knew your name.`;
    if (hour < 12) return `${night} An early riser, with the villagers.`;
    if (hour < 18) return `${night} Afternoons were for building.`;
    return `${night} Evenings belonged to Everthorn.`;
}

/** Slide 4: the hour you played most, on a Minecraft clock, in the viewer's own time zone. */
function ClockSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    // Rollback only renders in the browser, so the viewer's offset is known up front.
    const [offset] = useState(() => new Date().getTimezoneOffset());

    const { playtime } = rollback.data;
    const hours = toLocalHours(playtime.hourly_seconds_utc, offset);
    const max = Math.max(1, ...hours);
    const peak = hours.indexOf(Math.max(...hours));
    const clock = mcExtra("clock_item");
    const angle = (peak / 24) * 360;

    useTimeline([
        [200, () => play("ui.click", { volume: 0.3 })],
        [1700, () => play("note.bell", { volume: 0.6, pitch: 1.2 })],
        [2200, () => play("ui.toast", { volume: 0.6 })],
    ]);

    return (
        <SlideFrame color="#0f1526" style={{ background: "radial-gradient(ellipse at 50% 30%, #23305a 0%, #0f1526 60%, #070a12 100%)" }}>
            <div data-slot="clock-dial" className="absolute top-[70px] left-1/2 size-[220px] -translate-x-1/2">
                {/* 24 bars around the dial, one per local hour. */}
                {hours.map((seconds, hour) => (
                    <motion.div
                        key={hour}
                        className="absolute top-1/2 left-1/2 w-[6px] origin-bottom"
                        style={{
                            height: 30 + (seconds / max) * 70,
                            marginLeft: -3,
                            marginTop: -(30 + (seconds / max) * 70),
                            rotate: `${(hour / 24) * 360}deg`,
                            backgroundColor: hour === peak ? "#FFFF55" : hour >= 6 && hour < 18 ? "#E3B341" : "#5b6fb3",
                            opacity: hour === peak ? 1 : 0.75,
                        }}
                        initial={reduced ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ ...POP, delay: 0.15 + hour * 0.03 }}
                    />
                ))}
                <div className="absolute top-1/2 left-1/2 size-[96px] -translate-1/2 rounded-full bg-[#0f1526]" />
                <PopIn delay={0.3} className="absolute top-1/2 left-1/2 -translate-1/2">
                    {clock ? (
                        <img src={clock} alt="Clock" width={80} height={80} className="[image-rendering:pixelated]" draggable={false} />
                    ) : null}
                </PopIn>
                {/* The hand ticks round in steps, like the in-game clock. */}
                <motion.div
                    className="absolute top-1/2 left-1/2 h-[104px] w-[4px] origin-bottom bg-white shadow-[0_0_8px_#fff]"
                    style={{ marginLeft: -2, marginTop: -104 }}
                    initial={reduced ? false : { rotate: angle - 270 }}
                    animate={{ rotate: angle }}
                    transition={{ duration: 1.4, delay: 0.4, ease: blocky(24) }}
                />
            </div>

            <div className="absolute inset-x-6 top-[330px]">
                <Reveal delay={0.9}>
                    <Kicker>Your peak hour</Kicker>
                </Reveal>
                <Stamp delay={1.7}>
                    <Headline className="mt-2">
                        You came alive at <span className="text-[#FFFF55]">{hourLabel(peak)}</span>
                    </Headline>
                </Stamp>
                <Reveal delay={1.9}>
                    <Body className="mt-3">{flavour(peak, playtime.night_share)}</Body>
                </Reveal>
                <p className="mt-2 font-minecraft-seven text-[11px] text-[#8a93b3]">Shown in your local time.</p>
            </div>

            <motion.div
                className="absolute inset-x-6 bottom-[56px]"
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30, delay: 2.2 }}
            >
                <McToast
                    icon={<McBanner banner={{ base: rollback.banner.base, layers: [] }} width={16} />}
                    heading="Pattern acquired!"
                    title={`Base colour: ${rollback.banner.base.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`}
                />
            </motion.div>
        </SlideFrame>
    );
}

export { ClockSlide, toLocalHours };
