import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";

import { McBanner, McButton } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";
import { cn } from "@/lib/utils.ts";
import type { BannerOut } from "@/components/features/rollback/types";

import { Reveal, Stamp, seeded } from "../motion-kit.tsx";
import { FAST, POP } from "../motion.ts";
import { Body, Headline, SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

/** Banners from other players shown around the viewer's own. */
const WALL_SIZE = 19;
const COLUMNS = 5;

interface WallBanner {
    key: string;
    banner: BannerOut;
    gamertag: string | null;
    mine: boolean;
}

/**
 * Slide 19: the outro. The viewer's banner hangs on a wall with everyone
 * else's who has finished their Rollback, and the world moves on to next year.
 */
function HallSlide({ rollback, server, play, restart }: SlideProps) {
    const reduced = useReducedMotion();
    const wallTexture = mcGround("polished_blackstone_bricks");

    const wall = useMemo<WallBanner[]>(() => {
        const others = (server?.hall ?? [])
            .filter((entry) => entry.thorny_id !== rollback.thorny_id)
            .slice(0, WALL_SIZE)
            .map((entry) => ({ key: String(entry.thorny_id), banner: entry.banner, gamertag: entry.gamertag ?? null, mine: false }));
        const mine: WallBanner = { key: "mine", banner: rollback.banner, gamertag: rollback.gamertag ?? null, mine: true };
        // Put the viewer's banner in the middle of the wall.
        const middle = Math.floor(others.length / 2);
        return [...others.slice(0, middle), mine, ...others.slice(middle)];
    }, [server, rollback]);

    const order = useMemo(() => {
        const random = seeded(rollback.thorny_id + 19);
        return wall.map(() => random());
    }, [wall, rollback.thorny_id]);

    const alone = wall.length === 1;
    const next = rollback.year + 1;
    const players = server?.players ?? null;

    return (
        <SlideFrame color="#18171b">
            <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-[56%] [image-rendering:pixelated]"
                style={{ backgroundImage: wallTexture ? `url(${wallTexture})` : undefined, backgroundSize: "48px 48px" }}
            />
            <div aria-hidden className="absolute inset-x-0 top-0 h-[56%] bg-gradient-to-b from-black/40 via-black/10 to-[#18171b]" />

            <div
                className={cn(
                    "absolute inset-x-4 top-[60px] grid justify-items-center gap-x-2 gap-y-3",
                    alone && "grid-cols-1",
                )}
                style={alone ? undefined : { gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
            >
                {wall.map((entry, i) => (
                    <motion.div
                        key={entry.key}
                        className="relative flex flex-col items-center"
                        initial={reduced ? { opacity: 0 } : { y: -40, opacity: 0, rotate: -3 }}
                        animate={{ y: 0, opacity: entry.mine || alone ? 1 : 0.8, rotate: 0 }}
                        transition={reduced ? FAST : { ...POP, delay: entry.mine ? 1.0 : 0.1 + order[i] * 0.7 }}
                        onAnimationStart={() => {
                            if (entry.mine && !reduced) window.setTimeout(() => play("block.chest_open", { volume: 0.4 }), 1000);
                        }}
                    >
                        <div className="h-[3px] w-[110%] bg-[#6b4a2b]" />
                        <div
                            className={cn(
                                "shadow-[3px_3px_0_rgba(0,0,0,0.5)]",
                                entry.mine && "outline-2 outline-offset-2 outline-[#FFFF55]",
                            )}
                        >
                            <McBanner banner={entry.banner} width={alone ? 96 : 44} />
                        </div>
                        {entry.mine ? (
                            <motion.span
                                className="absolute -bottom-5 font-minecraft-seven text-[11px] text-[#FFFF55]"
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...FAST, delay: 1.3 }}
                            >
                                You
                            </motion.span>
                        ) : null}
                    </motion.div>
                ))}
            </div>

            <div className="absolute inset-x-6 top-[58%]">
                <Reveal delay={1.5}>
                    <p className="font-minecraft-seven text-[13px] text-[#7EFC20]">[Server] World restored. Welcome to {next}.</p>
                </Reveal>
                <Stamp delay={1.8}>
                    <Headline className="mt-2">Rollback complete</Headline>
                </Stamp>
                <Reveal delay={2.2}>
                    <Body className="mt-3 text-[14px]">
                        {players
                            ? `${players.toLocaleString("en-GB")} players made Everthorn's ${rollback.year}. Thanks for being one of them.`
                            : `That was your ${rollback.year} in Everthorn. Thanks for being part of it.`}{" "}
                        Keep your banner close. See you in {next}.
                    </Body>
                </Reveal>
            </div>

            <Reveal delay={2.6} className="absolute inset-x-6 bottom-[64px]" data-interactive>
                <McButton
                    className="h-[48px] w-full text-[15px]"
                    onPress={() => play("ui.click")}
                    onClick={restart}
                >
                    Watch again
                </McButton>
            </Reveal>
        </SlideFrame>
    );
}

export { HallSlide };
