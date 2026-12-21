import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { McBanner, McButton } from "@/components/features/rollback/mc/index.ts";
import { ROLLBACK_YEAR } from "@/components/features/rollback/config.ts";
import { recordRollbackView } from "@/components/features/rollback/server/rollback-server.ts";
import { cn } from "@/lib/utils.ts";
import type { BannerOut, TitleOut } from "@/components/features/rollback/types";

import { CountUp, PopIn, Reveal, stagger } from "../motion-kit.tsx";
import { POP, SNAP } from "../motion.ts";
import { SlideFrame } from "./slide-frame.tsx";
import type { SlideProps } from "./types.ts";

interface ShareStats {
    hours: number;
    blocks: number;
    deaths: number;
    longest_daily_streak: number;
}

interface ShareCardProps extends Omit<React.ComponentProps<"div">, "title"> {
    gamertag: string;
    xuid: string | null;
    title: TitleOut;
    banner: BannerOut;
    stats: ShareStats;
    year?: number;
    /** Stagger the card's parts in; off for static pages and images. */
    animated?: boolean;
}

function headUrl(xuid: string): string {
    return `https://persona-secondary.franchise.minecraft-services.net/api/v1.0/profile/xuid/${xuid}/image/head`;
}

function shareUrl(gamertag: string): string {
    return `${window.location.origin}/rollback/u/${encodeURIComponent(gamertag)}`;
}

function cardImageUrl(gamertag: string): string {
    return `/api/rollback/card/${encodeURIComponent(gamertag)}`;
}

/** The card as an image file to attach to the share sheet, if this browser can share files. */
async function cardFile(gamertag: string): Promise<File | null> {
    if (typeof navigator.canShare !== "function") return null;
    try {
        const response = await fetch(cardImageUrl(gamertag), { signal: AbortSignal.timeout(4000) });
        if (!response.ok) return null;
        const file = new File([await response.blob()], `rollback-${gamertag}.png`, { type: "image/png" });
        return navigator.canShare({ files: [file] }) ? file : null;
    } catch {
        return null;
    }
}

/** The player's Rollback summed up on one card. Used in the story and on the public share page. */
function ShareCard({ gamertag, xuid, title, banner, stats, year = ROLLBACK_YEAR, animated = true, className, ...props }: ShareCardProps) {
    const [headFailed, setHeadFailed] = useState(false);
    const items: Array<[number, string]> = [
        [stats.hours, "hours played"],
        [stats.blocks, "blocks mined"],
        [stats.deaths, stats.deaths === 1 ? "death" : "deaths"],
        [stats.longest_daily_streak, "day quest streak"],
    ];
    const delay = (i: number) => (animated ? stagger(i, 0.35) : 0);

    return (
        <div
            data-slot="rollback-share-card"
            className={cn(
                "relative overflow-hidden border-[3px] border-[#E3B341] bg-[#221d18] p-4 text-[#F4EDDF] shadow-[6px_6px_0_rgba(0,0,0,0.6)]",
                className,
            )}
            {...props}
        >
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(227,179,65,0.18),transparent_60%)]" />
            <div className="relative flex items-baseline justify-between font-minecraft-ten tracking-wide">
                <span className="text-[17px]">
                    ROLLBACK <span className="text-[#E3B341]">{year}</span>
                </span>
                <span className="text-[11px] text-[#a89c88]">EVERTHORN</span>
            </div>

            <div className="relative mt-3 flex items-center gap-4">
                <div className="shrink-0 shadow-[3px_3px_0_rgba(0,0,0,0.5)]">
                    <McBanner banner={banner} width={64} />
                </div>
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        {xuid && !headFailed ? (
                            <img
                                src={headUrl(xuid)}
                                alt=""
                                width={28}
                                height={28}
                                className="size-7 shrink-0 [image-rendering:pixelated]"
                                onError={() => setHeadFailed(true)}
                            />
                        ) : null}
                        <p className="truncate font-minecraft-seven text-[18px]">{gamertag}</p>
                    </div>
                    <p className="mt-1 font-minecraft-ten text-[22px] leading-none text-[#FFFF55] [text-shadow:2px_2px_0_#3f2a00]">{title.name}</p>
                    <p className="mt-1 font-minecraft-seven text-[12px] text-[#E3B341]">
                        {title.key === "fresh_spawn"
                            ? "See you in Everthorn"
                            : title.rarity <= 1
                              ? "The only one in Everthorn"
                              : `1 of ${title.rarity} in Everthorn`}
                    </p>
                </div>
            </div>

            <div className="relative mt-4 grid grid-cols-2 gap-2">
                {items.map(([value, label], i) => {
                    const content = (
                        <div className="border-2 border-[#3a3129] bg-black/30 px-2.5 py-2">
                            <p className="font-minecraft-ten text-[24px] leading-none">
                                {animated ? <CountUp value={value} delay={delay(i)} duration={1} /> : value.toLocaleString("en-GB")}
                            </p>
                            <p className="mt-1 font-minecraft-seven text-[11px] text-[#a89c88]">{label}</p>
                        </div>
                    );
                    return animated ? (
                        <PopIn key={label} delay={delay(i)}>
                            {content}
                        </PopIn>
                    ) : (
                        <div key={label}>{content}</div>
                    );
                })}
            </div>

            <div className="relative mt-3 flex justify-between font-minecraft-seven text-[11px] text-[#8f8577]">
                <span>everthorn.net/rollback</span>
                <span className="text-[#7EFC20]">World restored ✓</span>
            </div>
        </div>
    );
}

/** Slide 18: the share card, with a button to share or copy its link. */
function ShareSlide({ rollback, play, preview }: SlideProps) {
    const [notice, setNotice] = useState<string | null>(null);
    const gamertag = rollback.gamertag ?? "Traveller";
    const stats: ShareStats = {
        hours: Math.round(rollback.data.playtime.total_seconds / 3600),
        blocks: rollback.data.mining.blocks_mined,
        deaths: rollback.data.deaths.deaths,
        longest_daily_streak: rollback.data.quests.longest_daily_streak,
    };

    function flash(message: string) {
        setNotice(message);
        play("ui.toast", { volume: 0.5 });
        window.setTimeout(() => setNotice(null), 2200);
    }

    // Fetched ahead of the tap: share sheets only open straight from a gesture.
    const cardRef = useRef<File | null>(null);
    useEffect(() => {
        if (preview || !rollback.gamertag) return;
        let live = true;
        void cardFile(rollback.gamertag).then((file) => {
            if (live) cardRef.current = file;
        });
        return () => {
            live = false;
        };
    }, [preview, rollback.gamertag]);

    async function share() {
        if (!rollback.gamertag) return;
        const url = shareUrl(rollback.gamertag);
        if (!preview) void recordRollbackView({ data: "shared" }).catch(() => undefined);
        const text = `I'm ${rollback.title.name} in Everthorn's Rollback ${rollback.year}.`;
        try {
            if (navigator.share) {
                // Phones get the card image itself; the link rides along.
                const file = cardRef.current;
                await navigator.share(file ? { files: [file], title: `Rollback ${rollback.year}`, text: `${text} ${url}` } : { title: `Rollback ${rollback.year}`, text, url });
                return;
            }
            await navigator.clipboard.writeText(url);
            flash("Link copied");
        } catch (error) {
            // Closing the share sheet is not an error worth showing.
            if (error instanceof DOMException && error.name === "AbortError") return;
            try {
                await navigator.clipboard.writeText(url);
                flash("Link copied");
            } catch {
                flash("Couldn't share, sorry");
            }
        }
    }

    return (
        <SlideFrame ground="deepslate_tiles" shade={0.65}>
            <Reveal delay={0.05} className="absolute inset-x-6 top-[62px] text-center">
                <p className="font-minecraft-seven text-[13px] tracking-wide text-[#bdb3a0] uppercase">Your year, on one card</p>
            </Reveal>

            <motion.div
                className="absolute inset-x-5 top-[13%]"
                initial={{ y: 60, rotate: -4, opacity: 0, scale: 0.92 }}
                animate={{ y: 0, rotate: 0, opacity: 1, scale: 1 }}
                transition={{ ...SNAP, delay: 0.15 }}
            >
                <ShareCard gamertag={gamertag} xuid={rollback.xuid} title={rollback.title} banner={rollback.banner} stats={stats} year={rollback.year} />
            </motion.div>

            <div className="absolute inset-x-6 bottom-[64px] space-y-3" data-interactive>
                <Reveal delay={1.1}>
                    <McButton
                        className="h-[50px] w-full text-[16px]"
                        disabled={!rollback.gamertag}
                        onPress={() => play("ui.click")}
                        onClick={share}
                        data-interactive
                    >
                        Share your Rollback
                    </McButton>
                    {rollback.gamertag && !preview ? (
                        <a
                            href={cardImageUrl(rollback.gamertag)}
                            download={`rollback-${rollback.gamertag}.png`}
                            className="mt-2 block text-center font-minecraft-seven text-[12px] text-[#d8cfbd] underline-offset-2 hover:underline"
                            data-interactive
                        >
                            Save the card as an image
                        </a>
                    ) : null}
                </Reveal>
                <Reveal delay={1.25}>
                    <p className="text-center font-minecraft-seven text-[12px] text-[#a89c88]">
                        Friends can see your card once you've finished your Rollback.
                    </p>
                </Reveal>
            </div>

            <AnimatePresence>
                {notice ? (
                    <motion.div
                        key="notice"
                        role="status"
                        className="absolute inset-x-0 bottom-[150px] z-30 mx-auto w-fit border-2 border-black bg-[#313233] px-3 py-1.5 font-minecraft-seven text-[13px] text-[#FFFF55] shadow-[3px_3px_0_rgba(0,0,0,0.5)]"
                        initial={{ opacity: 0, y: 10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={POP}
                    >
                        {notice}
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </SlideFrame>
    );
}

export { ShareCard, ShareSlide };
export type { ShareCardProps, ShareStats };
