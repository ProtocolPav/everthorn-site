import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { McBanner, McButton, McPanel } from "@/components/common/mc/index.ts";
import { bannerPattern, dyeHex, mcGround } from "@/lib/mc-assets.ts";

import { PopIn, Reveal, Stamp } from "../motion-kit.tsx";
import { FAST, POP, SNAP, STAGGER } from "../motion.ts";
import { Headline, Kicker, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

const SLOT_NAMES: Record<string, string> = {
    field: "Field",
    bend: "Bend",
    chief: "Chief",
    bordure: "Bordure",
    charge: "Charge",
};

function patternName(pattern: string): string {
    return pattern
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

interface PatternSlotProps {
    pattern: string;
    color: string;
    state: "woven" | "next" | "waiting";
}

/** One pattern in the loom's selection grid, drawn from the real mask. */
function PatternSlot({ pattern, color, state }: PatternSlotProps) {
    const src = bannerPattern(pattern);
    return (
        <McPanel
            variant={state === "next" ? "slot" : "darkSlot"}
            scale={2}
            className="relative grid aspect-[1/2] w-full place-items-center p-[3px]"
            data-state={state}
        >
            {src ? (
                <div
                    className="size-full"
                    style={{
                        backgroundColor: state === "waiting" ? "#5a5a5a" : color,
                        maskImage: `url(${src})`,
                        WebkitMaskImage: `url(${src})`,
                        maskSize: "100% 100%",
                        WebkitMaskSize: "100% 100%",
                        opacity: state === "woven" ? 0.45 : 1,
                    }}
                />
            ) : null}
            {state === "next" ? (
                <motion.div
                    aria-hidden
                    className="absolute inset-0 outline-2 outline-[#FFFF55]"
                    animate={{ opacity: [1, 0.35, 1] }}
                    transition={{ duration: 1.1, repeat: Infinity }}
                />
            ) : null}
        </McPanel>
    );
}

/**
 * Slide 16: the loom. Each press weaves one layer onto the banner and says
 * which part of the year earned it. Waits for the viewer.
 */
function LoomSlide({ rollback, onNext, play }: SlideProps) {
    const reduced = useReducedMotion();
    const { banner } = rollback;
    const total = banner.layers.length;
    const [woven, setWoven] = useState(0);
    const done = woven >= total;
    const loomFront = mcGround("loom_front");
    const loomTop = mcGround("loom_top");

    function weave() {
        if (done) return;
        const next = woven + 1;
        setWoven(next);
        play(next === total ? "loom.take" : "loom.select", { pitch: 0.9 + next * 0.06 });
    }

    function reset() {
        setWoven(0);
        play("ui.click", { volume: 0.5 });
    }

    return (
        <SlideFrame color="#2a211a">
            {/* Wooden backdrop from the loom's own side texture. */}
            <div
                aria-hidden
                className="absolute inset-0 opacity-25 [image-rendering:pixelated]"
                style={{ backgroundImage: loomTop ? `url(${loomTop})` : undefined, backgroundSize: "96px 96px" }}
            />
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(0,0,0,0.1),rgba(0,0,0,0.75)_80%)]" />

            <div className="absolute inset-x-5 top-[64px] bottom-[40px] flex flex-col gap-4">
                <div className="px-1">
                    <Reveal>
                        <Kicker className="text-[#E3B341]">Act IV · The Loom</Kicker>
                    </Reveal>
                    <Stamp delay={0.1}>
                        <Headline className="mt-1 text-[34px]">Remember those patterns?</Headline>
                    </Stamp>
                </div>

                <Reveal delay={0.25} className="shrink-0">
                    <McPanel variant="panel" scale={3} className="p-3" data-interactive>
                        <p className="mb-2 font-minecraft-seven text-[14px] text-[#3f3f3f]">Loom</p>
                        <div className="flex justify-between gap-3">
                            <div className="grid max-w-[180px] flex-1 grid-cols-3 content-start gap-1.5">
                                {banner.layers.map((layer, i) => (
                                    <PatternSlot
                                        key={`${i}-${layer.pattern}`}
                                        pattern={layer.pattern}
                                        color={dyeHex(layer.color)}
                                        state={i < woven ? "woven" : i === woven ? "next" : "waiting"}
                                    />
                                ))}
                            </div>
                            <div
                                className="relative grid place-items-center p-2 [image-rendering:pixelated]"
                                style={{ backgroundImage: loomFront ? `url(${loomFront})` : undefined, backgroundSize: "48px 48px" }}
                            >
                                <motion.div
                                    key={woven}
                                    initial={reduced || woven === 0 ? false : { y: -4, rotate: -1.5 }}
                                    animate={{ y: 0, rotate: 0 }}
                                    transition={POP}
                                    className="shadow-[4px_4px_0_rgba(0,0,0,0.5)]"
                                >
                                    <McBanner banner={banner} width={78} visibleLayers={woven} animated />
                                </motion.div>
                            </div>
                        </div>
                    </McPanel>
                </Reveal>

                {/* The weaving log: one line per layer, with the reason it earned. */}
                <div className="flex min-h-[112px] flex-1 flex-col justify-end space-y-1.5 overflow-hidden px-1 font-minecraft-seven text-[13px]">
                    <AnimatePresence initial={false}>
                        {banner.layers.slice(0, woven).map((layer, i) => (
                            <motion.div
                                key={`${i}-${layer.pattern}`}
                                className="flex items-baseline justify-between gap-3"
                                initial={{ opacity: 0, x: -14 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ ...SNAP, delay: STAGGER }}
                            >
                                <span className="shrink-0 text-[#FFFF55]">
                                    {i + 1}. {patternName(layer.pattern)}
                                    <span className="text-[#8f8577]"> · {SLOT_NAMES[layer.slot] ?? layer.slot}</span>
                                </span>
                                <span className="truncate text-right text-[#d8cfbd]">{layer.reason}</span>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                    {woven === 0 ? (
                        <motion.p className="text-[#a89c88]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...FAST, delay: 0.6 }}>
                            Every layer is something you did this year. Weave them in.
                        </motion.p>
                    ) : null}
                </div>

                <div className="shrink-0 space-y-2" data-interactive>
                    <AnimatePresence mode="wait" initial={false}>
                        {done ? (
                            <PopIn key="take">
                                <McButton
                                    className="h-[50px] w-full text-[16px] text-[#3a2600]"
                                    style={{ filter: "sepia(1) saturate(4) hue-rotate(-8deg) brightness(1.05)" }}
                                    onPress={() => play("ui.levelup", { volume: 0.6 })}
                                    onClick={onNext}
                                >
                                    Take your banner
                                </McButton>
                            </PopIn>
                        ) : (
                            <motion.div key="weave" exit={{ opacity: 0, scale: 0.95 }} transition={FAST}>
                                <McButton className="h-[50px] w-full text-[16px]" onClick={weave}>
                                    Weave next layer ({woven + 1}/{total})
                                </McButton>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <button
                        type="button"
                        onClick={reset}
                        className="block w-full py-1 text-center font-minecraft-seven text-[12px] text-[#a89c88] underline-offset-2 hover:underline disabled:opacity-0"
                        disabled={woven === 0}
                    >
                        Start over
                    </button>
                </div>
            </div>
        </SlideFrame>
    );
}

export { LoomSlide };
