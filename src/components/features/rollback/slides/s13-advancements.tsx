import { motion, useReducedMotion } from "motion/react";

import { McBanner, McToast } from "@/components/common/mc/index.ts";
import { bannerPattern, dyeHex, mcExtra } from "@/lib/mc-assets.ts";
import type { BannerLayerOut, BannerOut, BannerSlot } from "@/types/rollback";

import { CountUp, Reveal, Stamp, stagger, useTimeline } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { Body, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const SLOT_NAMES: Record<BannerSlot, string> = {
    field: "Field",
    bend: "Bend",
    chief: "Chief",
    bordure: "Bordure",
    charge: "Charge",
};

function colorName(color: string): string {
    return color
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function ExtraIcon({ name, size = 30 }: { name: string; size?: number }) {
    const src = mcExtra(name);
    if (!src) return <span className="inline-block" style={{ width: size, height: size }} />;
    return <img src={src} alt="" width={size} height={size} draggable={false} className="[image-rendering:pixelated]" />;
}

/** A small swatch of one banner pattern in its dye colour. */
function PatternSwatch({ layer, size = 30 }: { layer: BannerLayerOut; size?: number }) {
    const src = bannerPattern(layer.pattern);
    return (
        <span className="relative inline-block bg-[#2a2420]" style={{ width: size / 2, height: size }}>
            {src ? (
                <span
                    className="absolute inset-0"
                    style={{
                        backgroundColor: dyeHex(layer.color),
                        maskImage: `url(${src})`,
                        WebkitMaskImage: `url(${src})`,
                        maskSize: "100% 100%",
                        WebkitMaskSize: "100% 100%",
                    }}
                />
            ) : null}
        </span>
    );
}

interface PatternToastProps {
    /** The player's banner base colour, so a pale pattern still shows up. */
    base: BannerOut["base"];
    layers: BannerLayerOut[];
    slot: BannerSlot;
    delay: number;
}

/** "Pattern acquired!": the banner layer this slide earned, sliding in at the bottom. */
function PatternToast({ base, layers, slot, delay }: PatternToastProps) {
    const reduced = useReducedMotion();
    const layer = layers.find((l) => l.slot === slot);
    if (!layer) return null;
    return (
        <motion.div
            data-slot="pattern-toast"
            className="absolute right-4 bottom-[6%] left-4"
            initial={reduced ? { opacity: 0 } : { x: "110%" }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            transition={{ ...SNAP, delay }}
        >
            <McToast
                icon={<McBanner banner={{ base, layers: [layer] }} width={16} />}
                heading="Pattern acquired!"
                title={`${SLOT_NAMES[slot]}: ${colorName(layer.color)}`}
            />
        </motion.div>
    );
}

interface Advancement {
    heading: string;
    title: string;
    icon: string;
    /** Tailwind class for the heading colour. */
    tone: string;
}

function advancementsFor(quests: SlideProps["rollback"]["data"]["quests"]): Advancement[] {
    const list: Advancement[] = [];
    if (quests.first) list.push({ heading: "Advancement Made!", title: `First quest: ${quests.first.title}`, icon: "book_writable", tone: "text-[#FFFF55]" });
    if (quests.dailies > 0)
        list.push({ heading: "Goal Reached!", title: `${quests.dailies.toLocaleString("en-GB")} daily quests cleared`, icon: "clock_item", tone: "text-[#FFFF55]" });
    if (quests.longest_daily_streak > 1)
        list.push({ heading: "Challenge Complete!", title: `${quests.longest_daily_streak}-day daily streak`, icon: "totem", tone: "text-[#FF55FF]" });
    if (quests.percentile >= 0.5)
        list.push({
            heading: "Challenge Complete!",
            title: `More than ${Math.floor(quests.percentile * 100)}% of Everthorn`,
            icon: "compass_item",
            tone: "text-[#FF55FF]",
        });
    return list;
}

const STREAK_CELLS = 30;

/** Slide 13: quests as advancement toasts, plus your longest daily streak. */
function QuestsSlide({ rollback, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { quests } = rollback.data;
    const toasts = advancementsFor(quests);
    const streak = Math.min(STREAK_CELLS, quests.longest_daily_streak);
    const toastStart = 0.9;
    const streakStart = toastStart + toasts.length * 0.32 + 0.2;

    useTimeline([
        ...toasts.map((_, i): [number, () => void] => [(toastStart + i * 0.32) * 1000, () => play("ui.toast", { volume: 0.5 })]),
        [streakStart * 1000, () => play("note.pling", { pitch: 1 })],
        [(streakStart + 0.4) * 1000, () => play("note.pling", { pitch: 1.26 })],
        [(streakStart + 0.8) * 1000, () => play("note.pling", { pitch: 1.5 })],
        [(streakStart + 1.2) * 1000, () => play("ui.levelup", { volume: 0.4 })],
    ]);

    return (
        <SlideFrame ground="bookshelf" shade={0.85} data-slot="slide-quests">
            <div className="absolute inset-x-6 top-[10%]">
                <Reveal>
                    <Kicker>Quests</Kicker>
                </Reveal>
                <Stamp delay={0.1}>
                    <p className="font-minecraft-ten text-[84px] leading-none text-[#E3B341] [text-shadow:5px_5px_0_#000]">
                        <CountUp value={quests.completed} delay={0.15} duration={1} />
                    </p>
                </Stamp>
                <Reveal delay={0.3}>
                    <p className="font-minecraft-ten text-[24px] text-[#F4EDDF] [text-shadow:3px_3px_0_#000]">quests completed</p>
                </Reveal>
            </div>

            <div className="absolute inset-x-4 top-[36%] flex flex-col gap-2">
                {toasts.length === 0 ? (
                    <Reveal delay={0.6}>
                        <Body>No advancements yet. There's always next year.</Body>
                    </Reveal>
                ) : null}
                {toasts.map((toast, i) => (
                    <motion.div
                        key={i}
                        initial={reduced ? { opacity: 0 } : { x: "115%" }}
                        animate={reduced ? { opacity: 1 } : { x: 0 }}
                        transition={{ ...SNAP, delay: toastStart + stagger(i * 5) }}
                    >
                        <McToast icon={<ExtraIcon name={toast.icon} />} heading={toast.heading} title={toast.title} headingClassName={toast.tone} />
                    </motion.div>
                ))}
            </div>

            {quests.longest_daily_streak > 0 ? (
                <div className="absolute inset-x-6 bottom-[19%]">
                    <motion.p
                        className="flex justify-between font-minecraft-seven text-[13px] text-[#bdb3a0]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: streakStart }}
                    >
                        <span>Longest daily streak</span>
                        <span className="text-[#FFFF55]">{quests.longest_daily_streak} days</span>
                    </motion.p>
                    <div className="mt-2 grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[2px]">
                        {Array.from({ length: STREAK_CELLS }, (_, i) => (
                            <motion.div
                                key={i}
                                className="aspect-[1/2]"
                                initial={reduced ? false : { backgroundColor: "#3a332b", scaleY: 0.6 }}
                                animate={{ backgroundColor: i < streak ? "#7EFC20" : "#3a332b", scaleY: 1 }}
                                transition={{ ...POP, delay: streakStart + (i < streak ? i * 0.04 : 0.1) }}
                            />
                        ))}
                    </div>
                </div>
            ) : null}

            <PatternToast base={rollback.banner.base} layers={rollback.banner.layers} slot="chief" delay={streakStart + 1.3} />
        </SlideFrame>
    );
}

export { PatternSwatch, PatternToast, QuestsSlide };
