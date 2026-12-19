import { motion, useReducedMotion } from "motion/react";

import { mcGround } from "@/lib/mc-assets.ts";

import { CountUp, PopIn, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

interface Portal {
    key: "overworld" | "nether" | "the_end";
    label: string;
    frame: string;
    inside: string;
    tone: string;
    seconds: number;
}

function share(part: number, total: number): number {
    return total > 0 ? part / total : 0;
}

function headlineFor(nether: number, end: number): string {
    if (end >= 0.05) return "Touched by the Void";
    if (nether >= 0.1) return "One foot in the Nether";
    if (nether + end < 0.02) return "A true Overworlder";
    return "Mostly above ground";
}

function hours(seconds: number): string {
    const value = seconds / 3600;
    return value >= 10 ? Math.round(value).toLocaleString("en-GB") : value.toFixed(1);
}

function texture(name: string): string {
    const src = mcGround(name);
    return src ? `url(${src})` : "none";
}

/** One portal: a block frame whose inside fills up to the share of time spent there. */
function PortalColumn({ portal, fraction, index }: { portal: Portal; fraction: number; index: number }) {
    const reduced = useReducedMotion();
    const fill = Math.max(0.06, fraction);
    const delay = 0.55 + stagger(index * 3);

    return (
        <PopIn delay={delay} className="flex min-w-0 flex-1 flex-col items-center" data-slot="dimension-portal">
            <div
                className="relative w-full overflow-hidden"
                style={{
                    aspectRatio: "3 / 5",
                    backgroundImage: texture(portal.frame),
                    backgroundSize: "18px 18px",
                    imageRendering: "pixelated",
                    padding: 9,
                }}
            >
                <div className="relative size-full overflow-hidden bg-black/80">
                    <motion.div
                        className="absolute inset-x-0 bottom-0"
                        style={{
                            backgroundImage: texture(portal.inside),
                            backgroundSize: "32px 32px",
                            imageRendering: "pixelated",
                            boxShadow: `0 0 24px ${portal.tone}`,
                        }}
                        initial={reduced ? false : { height: "0%" }}
                        animate={{ height: `${fill * 100}%` }}
                        transition={{ ...SNAP, delay: delay + 0.25 }}
                    />
                    {portal.key === "nether" && !reduced ? (
                        <motion.div
                            aria-hidden
                            className="absolute inset-0 mix-blend-screen"
                            style={{ background: "radial-gradient(circle at 50% 70%, rgba(190,90,255,.45), transparent 65%)" }}
                            animate={{ opacity: [0.4, 0.9, 0.4] }}
                            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                        />
                    ) : null}
                </div>
            </div>
            <p className="mt-3 font-minecraft-ten text-[30px] leading-none [text-shadow:3px_3px_0_#000]" style={{ color: portal.tone }}>
                <CountUp value={fraction * 100} delay={delay + 0.25} duration={1} format={(v) => `${Math.round(v)}%`} />
            </p>
            <p className="mt-1 font-minecraft-seven text-[12px] text-[#e4dccb]">{portal.label}</p>
        </PopIn>
    );
}

/** Slide 11: time in each dimension, as three portals filling up. */
function DimensionsSlide({ rollback, play }: SlideProps) {
    const { overworld, nether, the_end } = rollback.data.dimensions;
    const total = overworld + nether + the_end;
    const portals: Portal[] = [
        { key: "overworld", label: "Overworld", frame: "planks_oak", inside: "grass_top", tone: "#7EFC20", seconds: overworld },
        { key: "nether", label: "The Nether", frame: "obsidian", inside: "portal", tone: "#C77DFF", seconds: nether },
        { key: "the_end", label: "The End", frame: "end_stone", inside: "end_portal", tone: "#E3E19A", seconds: the_end },
    ];
    const netherShare = share(nether, total);
    const endShare = share(the_end, total);
    const below = Math.round((netherShare + endShare) * 100);

    useTimeline([
        [550, () => play("portal.travel", { volume: 0.35, pitch: 1.3 })],
        [800, () => play("ui.pop", { pitch: 0.9 })],
        [980, () => play("ui.pop", { pitch: 1.05 })],
        [1160, () => play("ui.pop", { pitch: 1.2 })],
    ]);

    return (
        <SlideFrame ground="netherrack" shade={0.8} data-slot="slide-dimensions">
            <div className="absolute inset-x-6 top-[11%]">
                <Reveal>
                    <Kicker>Act III · The world around you</Kicker>
                </Reveal>
                <Stamp delay={0.15} className="mt-2">
                    <Headline>{headlineFor(netherShare, endShare)}</Headline>
                </Stamp>
                <Reveal delay={0.35} className="mt-3">
                    <Body>
                        {total > 0
                            ? `${below}% of your time was spent beyond the Overworld.`
                            : "No dimension hopping recorded this year."}
                    </Body>
                </Reveal>
            </div>

            <div className="absolute inset-x-6 top-[38%] flex items-end gap-4">
                {portals.map((portal, index) => (
                    <PortalColumn key={portal.key} portal={portal} fraction={share(portal.seconds, total)} index={index} />
                ))}
            </div>

            <motion.div
                className="absolute inset-x-6 bottom-[7%] flex justify-between border-t-2 border-white/15 pt-3 font-minecraft-seven text-[12px] text-[#bdb3a0]"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: 1.7 }}
            >
                {portals.map((portal) => (
                    <span key={portal.key}>
                        <span className="text-[#F4EDDF]">{hours(portal.seconds)} h</span> {portal.key === "the_end" ? "End" : portal.label.replace("The ", "")}
                    </span>
                ))}
            </motion.div>
        </SlideFrame>
    );
}

export { DimensionsSlide };
