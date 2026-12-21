import { motion } from "motion/react";

import { McBanner, McItemIcon, McToast, mcName } from "@/components/features/rollback/mc/index.ts";

import { PopIn, Reveal, Stamp, useTimeline } from "../motion-kit.tsx";
import { FAST, STAGGER } from "../motion.ts";
import { Body, Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const ACTION_VERBS = {
    mine: "First block you broke",
    place: "First block you placed",
    use: "First thing you used",
    kill: "First mob you took down",
} as const;

const DIMENSION_IDS: Record<string, string> = {
    overworld: "minecraft:overworld",
    nether: "minecraft:the_nether",
    the_end: "minecraft:the_end",
};

/**
 * Day of the year in the viewer's own time zone, counting New Year's Day as 1,
 * so it agrees with the local date and clock shown beside it. The year is cut
 * in UTC, so a login just after midnight UTC can be late on 31 December
 * locally; that still counts as day 1.
 */
function dayOfYear(date: Date, year: number): number {
    const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.max(1, Math.floor((local - Date.UTC(year, 0, 1)) / 86_400_000) + 1);
}

function lateness(day: number): string {
    if (day <= 1) return "Day one. You were there when the year began.";
    if (day <= 3) return `${day - 1} day${day === 2 ? "" : "s"} after everyone else. Fashionably late.`;
    if (day <= 14) return "Not the first through the door, but you made it.";
    return "The world had been waiting for you.";
}

/** Slide 2: the first login of the year, as the game's F3 debug overlay. */
function SpawnSlide({ rollback, play }: SlideProps) {
    const { time, first_action: action } = rollback.data.first_login;
    const date = time ? new Date(time) : null;
    const day = date ? dayOfYear(date, rollback.year) : null;
    const clock = date ? date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "--:--";
    const coords = action?.coordinates?.length === 3 ? action.coordinates.map((n) => Math.round(n)).join(" / ") : "? / ? / ?";
    const dimension = DIMENSION_IDS[action?.dimension ?? "overworld"] ?? action?.dimension ?? "minecraft:overworld";

    useTimeline([
        [120, () => play("ui.click", { volume: 0.3, pitch: 1.4 })],
        [900, () => play("dig.wood", { volume: 0.6 })],
        [1600, () => play("ui.toast", { volume: 0.6 })],
    ]);

    const debug: Array<[string, React.ReactNode]> = [
        ["", `Minecraft Bedrock (Everthorn ${rollback.year})`],
        ["XYZ: ", <span key="xyz" className="text-[#FFFF55]">{coords}</span>],
        ["Dimension: ", dimension],
        ["", day ? `Day ${day} · ${clock}` : "Day ? · --:--"],
    ];

    return (
        <SlideFrame ground="grass_top" shade={0.55} color="#3b5b26">
            <div data-slot="spawn-debug" className="absolute top-[64px] left-3 font-minecraft-seven text-[12px] leading-[1.6]">
                {debug.map(([label, value], i) => (
                    <motion.p
                        key={i}
                        className="w-fit bg-black/55 px-1 text-[#e0e0e0]"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...FAST, delay: 0.1 + i * STAGGER }}
                    >
                        {label}
                        {value}
                    </motion.p>
                ))}
            </div>

            <div className="absolute inset-x-6 top-[30%]">
                <Reveal delay={0.35}>
                    <Kicker>Your first login of {rollback.year}</Kicker>
                </Reveal>
                <Stamp delay={0.45}>
                    <Headline className="mt-2 text-[38px]">
                        {date
                            ? `You spawned in on ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`
                            : "You spawned in"}
                    </Headline>
                </Stamp>
                <Reveal delay={0.7}>
                    <Body className="mt-3">{day ? `At ${clock}. ${lateness(day)}` : "The world loaded, and so did you."}</Body>
                </Reveal>

                {action ? (
                    <Reveal delay={0.85} className="mt-6 flex items-center gap-4 border-2 border-black/60 bg-black/45 p-3">
                        <PopIn delay={0.95} className="grid size-[64px] shrink-0 place-items-center bg-black/30">
                            <McItemIcon item={action.reference} size={48} />
                        </PopIn>
                        <div className="min-w-0 font-minecraft-seven">
                            <p className="text-[12px] text-[#bdb3a0]">{ACTION_VERBS[action.type] ?? "First thing you did"}</p>
                            <p className="truncate text-[20px] text-[#F4EDDF]">{mcName(action.reference)}</p>
                            <p className="truncate text-[11px] text-[#8f8778]">{action.reference}</p>
                        </div>
                    </Reveal>
                ) : null}
            </div>

            <motion.div
                className="absolute inset-x-6 bottom-[64px]"
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30, delay: 1.6 }}
            >
                <McToast
                    icon={<McBanner banner={{ base: "white", layers: [] }} width={16} />}
                    heading="Item acquired!"
                    title="Blank Banner · hold on to it"
                />
            </motion.div>
        </SlideFrame>
    );
}

export { SpawnSlide };
