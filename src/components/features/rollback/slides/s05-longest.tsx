import { motion, useReducedMotion } from "motion/react";

import { McPanel } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";

import { CountUp, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const MC_DAY_SECONDS = 1200;

function formatDuration(seconds: number): string {
    // Round once, then split, so 7170 s reads "2h 0m" rather than "1h 60m".
    const minutes = Math.round(seconds / 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
}

/** Slide 5: the longest single session, plus the vanilla Statistics screen. */
function LongestSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { playtime } = rollback.data;
    const longest = playtime.longest_session;
    const start = longest ? new Date(longest.start) : null;
    const mcDays = longest ? Math.max(1, Math.floor(longest.seconds / MC_DAY_SECONDS)) : 0;
    const shownDays = Math.min(mcDays, 30);
    const sun = mcGround("gold_block");
    const moon = mcGround("lapis_block");

    useTimeline([
        [150, () => play("ui.pop", { volume: 0.4 })],
        [1300, () => play("ui.page", { volume: 0.6 })],
    ]);

    const stats: Array<[string, string]> = [
        ["Time played", formatDuration(playtime.total_seconds)],
        ["Sessions", playtime.sessions.toLocaleString("en-GB")],
        ["Average session", formatDuration(playtime.average_session_seconds)],
        ["Days played", `${playtime.days_played}`],
        ["Days missed", `${playtime.days_missed}`],
    ];

    return (
        <SlideFrame ground="tuff" shade={0.6}>
            <div className="absolute inset-x-6 top-[64px]">
                <Reveal>
                    <Kicker>
                        {start
                            ? `${start.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                            : "Your longest session"}
                    </Kicker>
                </Reveal>
                <Stamp delay={0.1}>
                    <p className="font-minecraft-ten text-[84px] leading-[0.95] text-[#E3B341] [text-shadow:5px_5px_0_#000]">
                        {longest ? (
                            <CountUp value={longest.seconds} delay={0.15} duration={1.3} format={(v) => formatDuration(v)} />
                        ) : (
                            "—"
                        )}
                    </p>
                </Stamp>
                <Reveal delay={0.3}>
                    <Headline className="text-[30px]">Your longest single session</Headline>
                </Reveal>
                {longest ? (
                    <Reveal delay={0.45}>
                        <Body className="mt-2">
                            {mcDays} Minecraft day{mcDays === 1 ? "" : "s"} in a row.
                            {mcDays >= 3 ? " You never once used a bed." : " Short, but it counted."}
                        </Body>
                    </Reveal>
                ) : null}
            </div>

            {shownDays > 0 ? (
                <div data-slot="longest-days" className="absolute inset-x-6 top-[47%] flex flex-wrap gap-[4px]">
                    {Array.from({ length: shownDays }, (_, i) => (
                        <motion.div
                            key={i}
                            className="size-[22px] border border-black/60"
                            style={{
                                backgroundImage: `url(${(i % 2 ? moon : sun) ?? ""})`,
                                backgroundSize: "100% 100%",
                                imageRendering: "pixelated",
                            }}
                            initial={reduced ? false : { opacity: 0, y: -12, scale: 0.5 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ ...POP, delay: stagger(i, 0.55) * 0.5 }}
                        />
                    ))}
                </div>
            ) : null}

            <motion.div
                className="absolute inset-x-5 bottom-[48px]"
                initial={reduced ? false : { opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SNAP, delay: 1.2 }}
            >
                <McPanel variant="panel" scale={3} className="px-3 py-2 text-[#313233]">
                    <p data-slot="stats-title" className="mb-1 text-center font-minecraft-seven text-[16px] text-[#313233]">
                        Statistics
                    </p>
                    {stats.map(([label, value], i) => (
                        <motion.div
                            key={label}
                            className="flex justify-between border-t border-black/15 py-[5px] font-minecraft-seven text-[14px]"
                            initial={reduced ? false : { opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ ...SNAP, delay: 1.35 + i * 0.07 }}
                        >
                            <span>{label}</span>
                            <span className="text-[#5a5a5a]">{value}</span>
                        </motion.div>
                    ))}
                </McPanel>
            </motion.div>
        </SlideFrame>
    );
}

export { LongestSlide };
