import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils.ts";
import type { MyRollback } from "@/components/features/rollback/server/rollback-server.ts";
import type { RollbackServerOut } from "@/components/features/rollback/types";

import { rollbackAudio } from "./audio.ts";
import { FitStage } from "./fit-stage.tsx";
import { ChunkLoad, Cracks } from "./motion-kit.tsx";
import { FAST, SLIDE_DURATION, SNAP } from "./motion.ts";
import { ACT_LAYERS } from "./theme.ts";
import type { SlideDef, SlideProps } from "./slides/types.ts";

/** How long the cracks take to break a slide before the next loads in. */
const BREAK_MS = 170;
/** A press longer than this pauses instead of tapping. */
const HOLD_MS = 220;
/** Horizontal distance that counts as a swipe. */
const SWIPE_PX = 50;
/** Movement that turns a press into a drag, so it can't become a hold. */
const DRAG_PX = 10;
/** Elements inside a slide that handle their own input. */
const CONTROLS = "button, a, input, [data-interactive]";

interface StoryPlayerProps {
    rollback: MyRollback;
    server: RollbackServerOut | null;
    slides: SlideDef[];
    /** Where the close button goes. */
    onClose?: () => void;
    /** Called once, when the slide with this key (or the last slide) is reached. */
    onComplete?: () => void;
    completeAt?: string;
    initialIndex?: number;
    /** Staff preview of someone else's Rollback. */
    preview?: boolean;
}

function visibleSlides(slides: SlideDef[], hidden: string[]): SlideDef[] {
    return slides.filter((slide) => !slide.hideKey || !hidden.includes(slide.hideKey));
}

function useMuted(): [boolean, (muted: boolean) => void] {
    const [muted, setMuted] = useState(rollbackAudio.isMuted);
    useEffect(() => rollbackAudio.onMuteChange(setMuted), []);
    return [muted, (next) => rollbackAudio.setMuted(next)];
}

interface ProgressProps {
    count: number;
    index: number;
    progress: number;
}

function ProgressBars({ count, index, progress }: ProgressProps) {
    return (
        <div data-slot="rollback-progress" className="flex gap-[3px]">
            {Array.from({ length: count }, (_, i) => (
                <div key={i} className="h-[3px] flex-1 overflow-hidden bg-white/25">
                    <div
                        className="h-full bg-white"
                        style={{ width: i < index ? "100%" : i === index ? `${Math.min(1, progress) * 100}%` : "0%" }}
                    />
                </div>
            ))}
        </div>
    );
}

/**
 * Plays a Rollback like a story: one slide at a time, auto-advancing, with
 * taps, swipes and arrow keys to move, and a press-and-hold to pause. Each
 * slide breaks like a block on the way out and loads in like a chunk.
 */
function StoryPlayer({ rollback, server, slides: allSlides, onClose, onComplete, completeAt, initialIndex = 0, preview = false }: StoryPlayerProps) {
    const reduced = useReducedMotion();
    const slides = useMemo(() => visibleSlides(allSlides, rollback.hidden), [allSlides, rollback.hidden]);
    const [index, setIndex] = useState(Math.min(initialIndex, slides.length - 1));
    const [progress, setProgress] = useState(0);
    const [paused, setPaused] = useState(false);
    // Holding to pause is separate from the pause button, so letting go never un-pauses a paused story.
    const [holding, setHolding] = useState(false);
    const stopped = paused || holding;
    const [breaking, setBreaking] = useState(0);
    const [muted, setMuted] = useMuted();
    const completed = useRef(false);
    const elapsed = useRef(0);
    const press = useRef<{ x: number; y: number; at: number; held: boolean } | null>(null);
    const holdTimer = useRef<number | null>(null);
    const busy = useRef(false);

    const slide = slides[index];
    const duration = slide.duration ?? SLIDE_DURATION;

    const goTo = useCallback(
        (next: number) => {
            if (busy.current || next === index) return;
            if (next < 0) {
                elapsed.current = 0;
                setProgress(0);
                return;
            }
            if (next >= slides.length) return;
            busy.current = true;
            rollbackAudio.play("dig.stone", { volume: 0.45, pitch: 0.9 + Math.random() * 0.2 });
            const finish = () => {
                elapsed.current = 0;
                setProgress(0);
                setBreaking(0);
                setIndex(next);
                busy.current = false;
            };
            if (reduced) return finish();
            // Run the cracks up through the destroy stages, then swap.
            const start = performance.now();
            const tick = (now: number) => {
                const t = (now - start) / BREAK_MS;
                if (t >= 1) return finish();
                setBreaking(t);
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        },
        [index, slides.length, reduced],
    );

    const next = useCallback(() => goTo(index + 1), [goTo, index]);
    // Slides that wait for their own button only move on from there, not from taps.
    const advance = useCallback(() => {
        if (!slide.waitForAction) next();
    }, [next, slide.waitForAction]);
    const previous = useCallback(() => goTo(index - 1), [goTo, index]);
    const restart = useCallback(() => goTo(0), [goTo]);

    // Auto-advance clock.
    useEffect(() => {
        if (stopped || !Number.isFinite(duration)) return;
        let last = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            elapsed.current += now - last;
            last = now;
            const p = elapsed.current / duration;
            setProgress(p);
            if (p >= 1) {
                if (index < slides.length - 1) next();
                return;
            }
            frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [stopped, duration, index, slides.length, next]);

    // Music follows the act.
    useEffect(() => {
        if (rollbackAudio.isUnlocked) rollbackAudio.setThemeLayers(ACT_LAYERS[slide.act]);
    }, [slide.act]);

    useEffect(() => () => rollbackAudio.stopTheme(), []);

    useEffect(() => {
        const target = completeAt ? slides.findIndex((s) => s.key === completeAt) : -1;
        if (index >= (target >= 0 ? target : slides.length - 1) && !completed.current) {
            completed.current = true;
            onComplete?.();
        }
    }, [index, slides, completeAt, onComplete]);

    // Keyboard.
    useEffect(() => {
        function onKey(event: KeyboardEvent) {
            // Keys aimed at a focused control belong to that control.
            if (event.target instanceof Element && event.target.closest(CONTROLS) && (event.key === " " || event.key === "Enter")) return;
            if (event.key === "ArrowRight") advance();
            else if (event.key === "ArrowLeft") previous();
            else if (event.key === " ") {
                event.preventDefault();
                setPaused((value) => !value);
            } else if (event.key === "Escape") onClose?.();
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [advance, previous, onClose]);

    // Pause while the tab is hidden.
    useEffect(() => {
        function onVisibility() {
            if (document.hidden) {
                setPaused(true);
                rollbackAudio.suspend();
            } else if (rollbackAudio.isUnlocked) {
                rollbackAudio.unlock();
            }
        }
        document.addEventListener("visibilitychange", onVisibility);
        return () => document.removeEventListener("visibilitychange", onVisibility);
    }, []);

    function unlockAudio() {
        const first = !rollbackAudio.isUnlocked;
        // Every gesture, not just the first: iOS can leave or put the audio back to sleep.
        rollbackAudio.unlock();
        if (first) rollbackAudio.setThemeLayers(ACT_LAYERS[slide.act]);
    }

    function clearHold() {
        if (holdTimer.current) window.clearTimeout(holdTimer.current);
        holdTimer.current = null;
    }

    function onPointerDown(event: React.PointerEvent) {
        unlockAudio();
        // Let buttons and other controls inside a slide handle their own taps.
        if ((event.target as HTMLElement).closest(CONTROLS)) return;
        // Keep receiving the pointer even if it's released outside the frame.
        event.currentTarget.setPointerCapture?.(event.pointerId);
        press.current = { x: event.clientX, y: event.clientY, at: performance.now(), held: false };
        clearHold();
        holdTimer.current = window.setTimeout(() => {
            if (press.current) {
                press.current.held = true;
                setHolding(true);
            }
        }, HOLD_MS);
    }

    function onPointerMove(event: React.PointerEvent) {
        const start = press.current;
        if (!start || start.held) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_PX) clearHold();
    }

    function onPointerUp(event: React.PointerEvent) {
        // iOS counts the release of a tap as the gesture that may start audio, not the press.
        unlockAudio();
        clearHold();
        const start = press.current;
        press.current = null;
        if (!start) return;
        if (start.held) setHolding(false);
        const dx = event.clientX - start.x;
        // A slow swipe can outlast the hold timer; a long enough drag is still a swipe.
        if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
            if (dx < 0) advance();
            else previous();
            return;
        }
        if (start.held) return;
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        if (event.clientX - rect.left < rect.width / 3) previous();
        else advance();
    }

    function onPointerAbort() {
        clearHold();
        press.current = null;
        setHolding(false);
    }

    const play: SlideProps["play"] = useCallback((sound, options) => rollbackAudio.play(sound, options), []);
    const Slide = slide.component;

    return (
        <div
            data-slot="rollback-stage"
            className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#110e0b]"
            style={{ "--rollback-tint": slide.tint } as React.CSSProperties}
        >
            {/* Desktop backdrop: the slide's colour, blurred behind the phone frame. */}
            <motion.div
                aria-hidden
                className="absolute inset-0 hidden sm:block"
                animate={{ backgroundColor: slide.tint }}
                transition={{ duration: 0.6 }}
                style={{ filter: "blur(80px) saturate(1.2)", opacity: 0.55 }}
            />

            <div
                data-slot="rollback-frame"
                className={cn(
                    "relative h-dvh w-full touch-none overflow-hidden bg-[#221d18] text-[#F4EDDF] select-none",
                    "sm:aspect-[9/16] sm:h-[min(92dvh,900px)] sm:w-auto sm:rounded-[14px] sm:shadow-[0_30px_80px_rgba(0,0,0,0.55)]",
                )}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerAbort}
                onLostPointerCapture={() => {
                    // Fires after pointerup too; only matters if the press is still open.
                    if (press.current) onPointerAbort();
                }}
                onContextMenu={(event) => event.preventDefault()}
            >
                <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                        key={slide.key}
                        className="absolute inset-0"
                        initial={reduced ? { opacity: 0 } : false}
                        animate={{ opacity: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                        transition={FAST}
                    >
                        <FitStage>
                            <Slide rollback={rollback} server={server} active paused={stopped} onNext={next} restart={restart} play={play} preview={preview} />
                        </FitStage>
                        <ChunkLoad seed={index + 1} />
                    </motion.div>
                </AnimatePresence>

                <Cracks progress={breaking} className="z-50" />

                {/* Chrome over the slide. */}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-[60] bg-gradient-to-b from-black/45 to-transparent px-3 pt-3 pb-8">
                    <ProgressBars count={slides.length} index={index} progress={Number.isFinite(duration) ? progress : 0} />
                    <div className="mt-2 flex items-center justify-between font-minecraft-seven text-[11px] tracking-wide text-white/80">
                        <span>
                            chunk {String(index + 1).padStart(2, "0")} / {slides.length} restored
                        </span>
                        <div className="pointer-events-auto flex items-center gap-1">
                            <motion.button
                                type="button"
                                aria-label={paused ? "Play" : "Pause"}
                                className="grid size-8 place-items-center rounded-sm hover:bg-white/10"
                                whileTap={{ scale: 0.85 }}
                                transition={SNAP}
                                onClick={() => setPaused((value) => !value)}
                            >
                                {paused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
                            </motion.button>
                            <motion.button
                                type="button"
                                aria-label={muted ? "Unmute" : "Mute"}
                                className="grid size-8 place-items-center rounded-sm hover:bg-white/10"
                                whileTap={{ scale: 0.85 }}
                                transition={SNAP}
                                onClick={() => {
                                    unlockAudio();
                                    setMuted(!muted);
                                }}
                            >
                                {muted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
                            </motion.button>
                            {onClose ? (
                                <motion.button
                                    type="button"
                                    aria-label="Close Rollback"
                                    className="grid size-8 place-items-center rounded-sm hover:bg-white/10"
                                    whileTap={{ scale: 0.85 }}
                                    transition={SNAP}
                                    onClick={onClose}
                                >
                                    <XIcon className="size-4" />
                                </motion.button>
                            ) : null}
                        </div>
                    </div>
                </div>

                <AnimatePresence>
                    {paused ? (
                        <motion.div
                            key="paused"
                            className="pointer-events-none absolute inset-x-0 bottom-6 z-[60] text-center font-minecraft-seven text-xs text-white/70"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={FAST}
                        >
                            Game paused
                        </motion.div>
                    ) : null}
                </AnimatePresence>
            </div>
        </div>
    );
}

export { StoryPlayer, visibleSlides };
