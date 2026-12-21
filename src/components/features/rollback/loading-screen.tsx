import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

import { McButton, McPanel } from "@/components/features/rollback/mc/index.ts";
import { mcGround } from "@/components/features/rollback/lib/mc-assets.ts";
import type { RollbackStatusOut } from "@/components/features/rollback/types";

import { ROLLBACK_OPENS_AT } from "@/components/features/rollback/config.ts";

import { formatCountdown, useCountdown } from "./countdown.ts";
import { SNAP } from "./motion.ts";

const BLOCKS = ["grass_top", "dirt", "stone", "deepslate", "iron_ore", "coal_ore", "gold_ore", "diamond_ore", "emerald_ore", "redstone_ore"];

function Screen({ children }: { children: React.ReactNode }) {
    const ground = mcGround("dirt");
    return (
        <div
            data-slot="rollback-screen"
            className="fixed inset-0 grid place-items-center px-6 text-center text-[#F4EDDF]"
            style={{ backgroundColor: "#2b1f16", backgroundImage: ground ? `url(${ground})` : undefined, backgroundSize: "64px 64px", imageRendering: "pixelated" }}
        >
            <div aria-hidden className="absolute inset-0 bg-black/60" />
            <div className="relative flex max-w-sm flex-col items-center [image-rendering:auto]">{children}</div>
        </div>
    );
}

interface LoadingScreenProps {
    status?: RollbackStatusOut | null;
}

interface LoadingBlocksProps {
    /** 0..1; blocks light up to here. Null keeps them all shimmering. */
    progress: number | null;
}

/** A row of real ore blocks that light up as progress comes in. */
function LoadingBlocks({ progress }: LoadingBlocksProps) {
    const reduced = useReducedMotion();
    return (
        <div
            className="mt-6 flex gap-1"
            role={progress === null ? undefined : "progressbar"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress === null ? undefined : Math.round(progress * 100)}
        >
            {BLOCKS.map((block, i) => {
                const lit = progress !== null && progress * BLOCKS.length > i;
                const texture = mcGround(block);
                return (
                    <motion.div
                        key={block}
                        className="size-6 border border-black/60"
                        style={{ backgroundImage: texture ? `url(${texture})` : undefined, backgroundSize: "cover", imageRendering: "pixelated" }}
                        animate={reduced ? { opacity: lit ? 1 : 0.2 } : { opacity: lit ? 1 : [0.15, 0.4, 0.15], y: lit ? 0 : [0, -3, 0] }}
                        transition={lit ? SNAP : { duration: 1.2, repeat: Infinity, delay: i * 0.08 }}
                    />
                );
            })}
        </div>
    );
}

/**
 * Shown while NexusCore computes the player's Rollback: the world-loading
 * screen from the game, with blocks that light up as progress comes in.
 */
function LoadingScreen({ status }: LoadingScreenProps) {
    const progress = Math.max(0, Math.min(1, status?.progress ?? 0));
    const queued = status?.status === "queued" && (status.position ?? 0) > 0;

    return (
        <Screen>
            <p className="font-minecraft-seven text-[18px] [text-shadow:2px_2px_0_#000]">Restoring your world…</p>
            <p className="mt-2 font-minecraft-seven text-[13px] text-[#bdb3a0]" aria-live="polite">
                {queued ? `Waiting in line: ${status?.position} ahead of you` : status?.status === "computing" ? "Building terrain" : "Preparing"}
            </p>
            <LoadingBlocks progress={progress} />
        </Screen>
    );
}

interface ComingSoonScreenProps {
    action?: { label: string; onClick: () => void };
    /** Called when the countdown reaches zero, then again with backoff while the server still says it's closed. */
    onOpen?: () => void;
}

/** Seconds between rechecks once the countdown has run out, in case the browser clock runs fast. */
const OPEN_RETRY_S = [0, 5, 15, 30, 60];

/**
 * Before Rollback opens: the same world-loading screen, stuck loading, with
 * a countdown to the opening.
 */
function ComingSoonScreen({ action, onOpen }: ComingSoonScreenProps) {
    const countdown = useCountdown(ROLLBACK_OPENS_AT);
    const done = countdown?.done ?? false;
    const onOpenRef = useRef(onOpen);
    onOpenRef.current = onOpen;
    useEffect(() => {
        if (!done) return;
        let attempt = 0;
        let timer = 0;
        const check = () => {
            onOpenRef.current?.();
            const wait = OPEN_RETRY_S[Math.min(++attempt, OPEN_RETRY_S.length - 1)];
            timer = window.setTimeout(check, wait * 1000);
        };
        check();
        return () => window.clearTimeout(timer);
    }, [done]);
    const opensOn = new Date(ROLLBACK_OPENS_AT).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    return (
        <Screen>
            <p className="font-minecraft-ten text-[44px] leading-none [text-shadow:4px_4px_0_#000]">
                ROLLBACK <span className="text-[#E3B341]">2026</span>
            </p>
            <p className="mt-4 font-minecraft-seven text-[18px] [text-shadow:2px_2px_0_#000]">Loading…</p>
            <p className="mt-2 font-minecraft-seven text-[13px] text-[#bdb3a0]">
                Coming soon. Your year rewinds on {opensOn}.
            </p>
            <LoadingBlocks progress={null} />
            <p className="mt-5 h-5 font-minecraft-seven text-[15px] tabular-nums text-[#FFFF55]" aria-live="off">
                {countdown ? (countdown.done ? "Opening…" : formatCountdown(countdown)) : ""}
            </p>
            {action ? (
                <McButton className="mt-6 h-11 w-64 text-[15px]" onClick={action.onClick}>
                    {action.label}
                </McButton>
            ) : null}
        </Screen>
    );
}

interface GateScreenProps {
    title: string;
    body: string;
    action?: { label: string; onClick: () => void };
}

/** Signed out, not a member, not open yet: a short message in a game panel. */
function GateScreen({ title, body, action }: GateScreenProps) {
    return (
        <Screen>
            <McPanel variant="hint" scale={3} className="w-full px-5 py-6">
                <p className="font-minecraft-ten text-[26px] leading-tight [text-shadow:3px_3px_0_#000]">{title}</p>
                <p className="mt-3 font-minecraft-seven text-[14px] leading-relaxed text-[#e4dccb]">{body}</p>
                {action ? (
                    <McButton className="mt-5 h-11 w-full text-[16px]" onClick={action.onClick}>
                        {action.label}
                    </McButton>
                ) : null}
            </McPanel>
        </Screen>
    );
}

export { ComingSoonScreen, GateScreen, LoadingScreen };
