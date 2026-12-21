import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";

import { mcExtra } from "@/components/features/rollback/lib/mc-assets.ts";
import { cn } from "@/lib/utils.ts";

import { POP, SNAP, STAGGER } from "./motion.ts";

/** Deterministic pseudo-random numbers, so animations look the same every render. */
function seeded(seed: number): () => number {
    let state = seed || 1;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

interface StampProps extends React.ComponentProps<"div"> {
    delay?: number;
}

/** A headline that slams down from slightly above and too big, like a stamp. */
function Stamp({ delay = 0, className, children, ...props }: StampProps) {
    const reduced = useReducedMotion();
    return (
        <motion.div
            data-slot="stamp"
            className={className}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.35, y: -12, rotate: -2, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0, filter: "blur(0px)" }}
            transition={{ ...SNAP, delay }}
            {...(props as React.ComponentProps<typeof motion.div>)}
        >
            {children}
        </motion.div>
    );
}

interface RevealProps extends React.ComponentProps<"div"> {
    delay?: number;
    /** Direction it comes from. */
    from?: "below" | "above" | "left" | "right" | "none";
    distance?: number;
}

/** Slides and fades in once. The everyday entrance. */
function Reveal({ delay = 0, from = "below", distance = 18, className, children, ...props }: RevealProps) {
    const reduced = useReducedMotion();
    const offset = reduced || from === "none"
        ? {}
        : from === "below" ? { y: distance } : from === "above" ? { y: -distance } : from === "left" ? { x: -distance } : { x: distance };
    return (
        <motion.div
            data-slot="reveal"
            className={className}
            initial={{ opacity: 0, ...offset }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ ...SNAP, delay }}
            {...(props as React.ComponentProps<typeof motion.div>)}
        >
            {children}
        </motion.div>
    );
}

interface PopInProps extends React.ComponentProps<"div"> {
    delay?: number;
}

/** Scales up from nothing with a bounce. For icons and badges. */
function PopIn({ delay = 0, className, children, ...props }: PopInProps) {
    const reduced = useReducedMotion();
    return (
        <motion.div
            data-slot="pop-in"
            className={className}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.2 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...POP, delay }}
            {...(props as React.ComponentProps<typeof motion.div>)}
        >
            {children}
        </motion.div>
    );
}

/** Delay for the i-th item of a staggered list. */
function stagger(index: number, start = 0): number {
    return start + index * STAGGER;
}

interface CountUpProps {
    value: number;
    /** Seconds. */
    duration?: number;
    delay?: number;
    format?: (value: number) => string;
    className?: string;
    onDone?: () => void;
}

const defaultFormat = (value: number) => Math.round(value).toLocaleString("en-GB");

/** A number that rolls up from zero, slowing at the end. */
function CountUp({ value, duration = 1.4, delay = 0, format = defaultFormat, className, onDone }: CountUpProps) {
    const reduced = useReducedMotion();
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true });

    useEffect(() => {
        const node = ref.current;
        if (!node || !inView) return;
        if (reduced) {
            node.textContent = format(value);
            onDone?.();
            return;
        }
        const controls = animate(0, value, {
            duration,
            delay,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (latest) => {
                node.textContent = format(latest);
            },
            onComplete: onDone,
        });
        return () => controls.stop();
        // onDone and format are expected to be stable enough; re-running would restart the count.
    }, [inView, value, duration, delay, reduced]);

    return (
        <span ref={ref} data-slot="count-up" className={cn("tabular-nums", className)}>
            {format(0)}
        </span>
    );
}

interface ChunkLoadProps {
    /** Changes whenever a new slide appears, restarting the effect. */
    seed: number;
    columns?: number;
    rows?: number;
    /** Seconds the whole grid takes to clear. */
    duration?: number;
    color?: string;
}

/**
 * The signature slide entrance: the slide is covered by a grid of blocks that
 * vanish in a random order, like chunks loading in around the player.
 */
function ChunkLoad({ seed, columns = 6, rows = 13, duration = 0.38, color = "#221d18" }: ChunkLoadProps) {
    const reduced = useReducedMotion();
    const tiles = useMemo(() => {
        const random = seeded(seed * 7919 + 13);
        return Array.from({ length: columns * rows }, (_, index) => ({ index, delay: random() * duration }));
    }, [seed, columns, rows, duration]);

    if (reduced) return null;

    return (
        <div
            key={seed}
            data-slot="chunk-load"
            aria-hidden
            className="pointer-events-none absolute inset-0 z-40 grid"
            style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
        >
            {tiles.map((tile) => (
                <motion.div
                    key={tile.index}
                    style={{ backgroundColor: color }}
                    initial={{ opacity: 1, scale: 1.02 }}
                    animate={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.12, delay: tile.delay, ease: "linear" }}
                />
            ))}
        </div>
    );
}

interface CracksProps {
    /** 0..1, how broken the block looks. */
    progress: number;
    className?: string;
}

/** The game's block-breaking cracks, drawn over anything. */
function Cracks({ progress, className }: CracksProps) {
    const stage = Math.max(0, Math.min(9, Math.floor(progress * 10)));
    const src = mcExtra(`destroy_stage_${stage}`);
    if (progress <= 0 || !src) return null;
    return (
        <div
            data-slot="cracks"
            aria-hidden
            className={cn("pointer-events-none absolute inset-0 mix-blend-multiply", className)}
            style={{ backgroundImage: `url(${src})`, backgroundSize: "64px 64px", imageRendering: "pixelated", opacity: 0.85 }}
        />
    );
}

/** Runs a callback once after a delay (ms) while mounted. */
function useTimeline(steps: Array<[number, () => void]>): void {
    useEffect(() => {
        const timers = steps.map(([at, run]) => window.setTimeout(run, at));
        return () => timers.forEach((timer) => window.clearTimeout(timer));
        // Steps run once per mount.
    }, []);
}

/** A number that becomes true after a delay (ms), for simple sequencing. */
function useAfter(ms: number): boolean {
    const [done, setDone] = useState(ms <= 0);
    useEffect(() => {
        if (ms <= 0) return;
        const timer = window.setTimeout(() => setDone(true), ms);
        return () => window.clearTimeout(timer);
    }, [ms]);
    return done;
}

export { ChunkLoad, CountUp, Cracks, PopIn, Reveal, Stamp, seeded, stagger, useAfter, useTimeline };
