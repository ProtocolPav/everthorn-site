import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

import { McBanner, McButton, McPanel } from "@/components/features/rollback/mc/index.ts";
import { formatCountdown, useCountdown } from "@/components/features/rollback/countdown.ts";
import { ROLLBACK_OPENS_AT, ROLLBACK_YEAR, isRollbackSeason } from "@/components/features/rollback/config.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";
import type { Countdown as CountdownState } from "@/components/features/rollback/countdown.ts";
import type { BannerOut } from "@/components/features/rollback/types";

/** A sample banner for the teaser; everyone's real one is woven in Rollback. */
const TEASER_BANNER: BannerOut = {
    base: "blue",
    layers: [
        { slot: "field", pattern: "gradient", color: "black", reason: "" },
        { slot: "bend", pattern: "bricks", color: "gray", reason: "" },
        { slot: "chief", pattern: "triangles_top", color: "yellow", reason: "" },
        { slot: "bordure", pattern: "curly_border", color: "light_blue", reason: "" },
        { slot: "charge", pattern: "flower", color: "orange", reason: "" },
    ],
};

const ease = [0.16, 1, 0.3, 1] as const;

function Countdown({ countdown }: { countdown: CountdownState | null }) {
    const opensOn = new Date(ROLLBACK_OPENS_AT).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
    return (
        <McPanel variant="hint" scale={3} className="inline-flex flex-col gap-1 px-5 py-4 text-left">
            <span className="font-minecraft-seven text-[12px] tracking-wide text-[#bdb3a0] uppercase">Coming soon · {opensOn}</span>
            <span className="h-7 font-minecraft-ten text-[24px] leading-7 tabular-nums text-[#FFFF55] [text-shadow:2px_2px_0_#000]">
                {countdown ? formatCountdown(countdown) : "Loading…"}
            </span>
        </McPanel>
    );
}

/**
 * Home page teaser for Rollback: a countdown before it opens, a button into
 * it during the season, and nothing after.
 */
function RollbackSection() {
    const reduced = useReducedMotion();
    const heading = useRef<HTMLHeadingElement>(null);
    const seen = useInView(heading, { once: true, amount: 0.3 });
    // Null on the server and the first client render, so both draw the countdown and agree.
    const countdown = useCountdown(ROLLBACK_OPENS_AT);
    if (Date.now() >= ROLLBACK_OPENS_AT && !isRollbackSeason()) return null;
    const open = countdown?.done ?? false;
    const ground = mcGround("deepslate");

    return (
        <section data-slot="rollback-section" className="px-4 md:px-8">
            <div
                className="relative grid overflow-hidden rounded-lg border md:grid-cols-[1fr_auto]"
                style={{ backgroundColor: "#1c1b20", backgroundImage: ground ? `url(${ground})` : undefined, backgroundSize: "64px 64px", imageRendering: "pixelated" }}
            >
                <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,rgba(227,179,65,0.18),rgba(0,0,0,0.82)_70%)]" />

                <div className="relative space-y-5 p-6 [image-rendering:auto] md:p-10">
                    <p className="font-minecraft-seven text-[13px] tracking-wide text-[#E3B341] uppercase">Everthorn's year in review</p>
                    <motion.h2
                        ref={heading}
                        className="font-minecraft-ten text-5xl leading-[0.95] text-[#F4EDDF] [text-shadow:4px_4px_0_#000] md:text-7xl"
                        initial={false}
                        animate={seen && !reduced ? { opacity: [0, 1], y: [-24, 0], scale: [1.08, 1] } : undefined}
                        transition={{ type: "spring", stiffness: 600, damping: 34 }}
                    >
                        ROLLBACK <span className="text-[#E3B341]">{ROLLBACK_YEAR}</span>
                    </motion.h2>
                    <p className="max-w-xl font-minecraft-seven text-[15px] leading-relaxed text-[#e4dccb]">
                        Every block you broke, every mob that got you, every night you stayed up too late. The world rewinds and plays your
                        year back, chunk by chunk, and ends with a banner woven just for you.
                    </p>
                    {open ? (
                        <Link to="/rollback" className="inline-block">
                            <McButton className="h-12 px-8 text-[16px]">Watch your Rollback</McButton>
                        </Link>
                    ) : (
                        <Countdown countdown={countdown} />
                    )}
                </div>

                <div className="relative hidden items-center justify-center px-14 py-8 md:flex">
                    <motion.div
                        initial={false}
                        animate={seen && !reduced ? { y: [-40, 0], opacity: [0, 1] } : undefined}
                        transition={{ duration: 0.9, ease }}
                        className="relative"
                    >
                        <div className="mx-auto h-2 w-[150px] bg-[#5b3b20] shadow-[0_2px_0_#000]" />
                        <motion.div
                            style={{ transformOrigin: "top center" }}
                            animate={reduced ? undefined : { rotate: [0, 1.2, -0.8, 0] }}
                            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                            className={open ? "" : "brightness-[0.45] saturate-0 drop-shadow-[0_0_10px_rgba(227,179,65,0.35)]"}
                        >
                            <McBanner banner={TEASER_BANNER} width={130} />
                        </motion.div>
                        {open ? null : (
                            <span className="absolute inset-0 grid place-items-center font-minecraft-ten text-6xl text-[#E3B341] [text-shadow:4px_4px_0_#000]">
                                ?
                            </span>
                        )}
                    </motion.div>
                </div>
            </div>
        </section>
    );
}

export { RollbackSection };
