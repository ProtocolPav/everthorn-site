import React from "react";
import {
    AnimatePresence,
    type MotionStyle,
    type MotionValue,
    animate,
    motion,
    useMotionValue,
    useMotionValueEvent,
    useReducedMotion,
    useSpring,
    useTransform,
    useVelocity,
} from "motion/react";
import { useOL } from "rlayers";

import { useCoarsePointer } from "@/hooks/use-coarse-pointer.ts";
import { useHapticDrag } from "@/hooks/use-haptic-drag.ts";
import { type EdgeSide, useEdgeZoom } from "@/components/features/map/hooks/use-edge-zoom.ts";
import { PX_PER_ZOOM_LEVEL, ZOOM_NOTCHES, clampZoom, zoomTier } from "@/components/features/map/lib/edge-zoom.ts";
import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";
import { cn } from "@/lib/utils";
import { ZoomTierIcon, preloadZoomTierImages } from "./zoom-tier-icon";

const SIDES: EdgeSide[] = ["left", "right"];

/** A mark on every zoom level, and a smaller one halfway to the next. */
const RAIL_MARKS = ZOOM_NOTCHES.flatMap((zoom) => (zoom < MAP_ZOOM.max ? [zoom, zoom + 0.5] : [zoom]));
/** How much later the rail's marks come in, per zoom level away from the finger. */
const MARK_STAGGER_MS = 18;
/** How far the marks at the finger move out from the edge. Together they bulge around the thumb. */
const BULGE_PX = 16;
/** The toggle is a tiny piece of the rail, bulge and all: these are the widths of its marks. */
const TOGGLE_MARKS = [6, 9, 14, 9, 6];

/** After the map is drawn, it gets this long to fade in before the toggle shows what it does. */
const RIPPLE_DELAY_MS = 700;
/** With a slow connection or a map that keeps moving, it doesn't wait any longer than this. */
const RIPPLE_LATEST_MS = 5000;
const RIPPLE_SECONDS = 1.5;
/** How far the ripple runs from the toggle, up and then down, in zoom levels. */
const RIPPLE_REACH = 2;
/** How much of the rail unfolds for it, in zoom levels to each side. */
const RIPPLE_RAIL = 3;

/** From the finger up to the middle of the creature, so the thumb doesn't cover it. */
const CREATURE_LIFT_PX = 62;
/** The closest the creature gets to the top of the map. */
const CREATURE_MIN_Y = 32;
/** The furthest the creature leans over, in degrees. */
const MAX_LEAN = 22;

/**
 * One-thumb zoom for touch screens, like Snapchat's camera: drag up or down anywhere along either
 * edge of the map. A rail opens at the thumb, with a notch and a haptic tick for every zoom level,
 * and the creature that lives at this height.
 */
export function EdgeZoomControl() {
    const isTouch = useCoarsePointer();
    if (!isTouch) return null;
    return <EdgeZoom />;
}

function EdgeZoom() {
    const { level, touch, press, step } = useEdgeZoom();
    const [notch, setNotch] = React.useState<number>(MAP_ZOOM.default);
    const { isRippling, endRipple } = useRipple(!!touch);
    useMotionValueEvent(level, "change", (zoom) => setNotch(clampZoom(Math.round(zoom))));

    React.useEffect(preloadZoomTierImages, []);

    return (
        <motion.div
            data-slot="map-edge-zoom"
            className="group/zoom pointer-events-none absolute inset-0 z-10 overflow-clip"
            style={{ "--level": level } as MotionStyle}
        >
            {SIDES.map((side) => {
                const isTouched = touch?.side === side;
                const drag = isTouched && touch.phase !== "resting" ? touch : null;
                return (
                    <React.Fragment key={side}>
                        {/* Drawn for the right edge. The left one is its mirror image */}
                        <div aria-hidden="true" className={cn("absolute inset-0", side === "left" && "-scale-x-100")}>
                            <EdgeToggle isTouched={isTouched} isHidden={!!drag || isRippling} />
                            {/* Only there while they're shown, so moving the map around costs nothing */}
                            <AnimatePresence>
                                {isRippling && <Ripple key="ripple" zoom={notch} onEnd={endRipple} />}
                                {drag && <DragRail key={drag.y} y={drag.y} zoom={drag.zoom} level={level} notch={notch} />}
                            </AnimatePresence>
                        </div>
                        <EdgeStrip side={side} notch={notch} onPress={press} onStep={step} />
                    </React.Fragment>
                );
            })}
        </motion.div>
    );
}

/** Once each time the map loads, unless someone already zooms or doesn't want movement. */
function useRipple(isTouched: boolean) {
    const { map } = useOL();
    const reducedMotion = useReducedMotion();
    const [ripple, setRipple] = React.useState<"waiting" | "running" | "done">("waiting");
    if (ripple !== "done" && (isTouched || reducedMotion)) setRipple("done");

    React.useEffect(() => {
        const run = () => setRipple((now) => (now === "waiting" ? "running" : now));
        let timer = window.setTimeout(run, RIPPLE_LATEST_MS);
        const handleDrawn = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(run, RIPPLE_DELAY_MS);
        };
        map.once("rendercomplete", handleDrawn);
        return () => {
            window.clearTimeout(timer);
            map.un("rendercomplete", handleDrawn);
        };
    }, [map]);

    const endRipple = React.useCallback(() => setRipple("done"), []);
    return { isRippling: ripple === "running", endRipple };
}

interface EdgeStripProps {
    side: EdgeSide;
    notch: number;
    onPress: ReturnType<typeof useEdgeZoom>["press"];
    onStep: (levels: number) => void;
}

/** The part that takes the touches: the whole side of the map, but thin and invisible. */
function EdgeStrip({ side, notch, onPress, onStep }: EdgeStripProps) {
    const strip = React.useRef<HTMLDivElement>(null);
    const tick = useHapticDrag(strip);

    React.useEffect(() => {
        const element = strip.current;
        if (!element) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            // The map pans with the arrow keys. It listens below React, so `onKeyDown` would be too late
            e.stopPropagation();
            onStep(e.key === "ArrowUp" ? 1 : -1);
        };
        element.addEventListener("keydown", handleKey);
        return () => element.removeEventListener("keydown", handleKey);
    }, [onStep]);

    return (
        <div
            ref={strip}
            data-slot="map-edge-zoom-strip"
            data-side={side}
            role="slider"
            // Both edges do the same, so only one of them is announced
            aria-hidden={side === "left"}
            tabIndex={side === "left" ? -1 : 0}
            aria-label="Map zoom"
            aria-orientation="vertical"
            aria-valuemin={MAP_ZOOM.min}
            aria-valuemax={MAP_ZOOM.max}
            aria-valuenow={notch}
            aria-valuetext={`Level ${notch}, ${zoomTier(notch).label}`}
            className={cn(
                // As wide as the map, so the haptics keep up with a thumb that swings inwards, but only its
                // outer 24px can be touched. Any deeper and it gets in the way of the map
                "pointer-events-auto absolute inset-x-0 top-16 bottom-0 touch-none outline-none select-none [-webkit-touch-callout:none]",
                side === "left" ? "[clip-path:inset(0_calc(100%-24px)_0_0)]" : "[clip-path:inset(0_0_0_calc(100%-24px))]",
            )}
            onPointerDown={(e) => onPress(side, e, tick)}
            onContextMenu={(e) => e.preventDefault()}
        />
    );
}

/** Says that there's something on the edge: a little piece of the rail, which the rest grows out of. */
function EdgeToggle({ isTouched, isHidden }: { isTouched: boolean; isHidden: boolean }) {
    return (
        <div
            data-slot="map-edge-zoom-toggle"
            className={cn(
                "absolute top-[60%] right-0 flex h-28 w-10 origin-right -translate-y-1/2 flex-col items-end justify-center gap-1.5 transition-[opacity,scale] duration-250 ease-out motion-reduce:transition-opacity",
                // Shade, so the marks can be read on snow too
                "bg-[radial-gradient(farthest-side_at_right,rgb(0_0_0/0.6),transparent)]",
                isHidden ? "opacity-0" : "opacity-100 group-has-focus-visible/zoom:scale-140",
                isTouched && "scale-125",
            )}
        >
            {TOGGLE_MARKS.map((width, i) => (
                <div key={i} className="h-[3px] rounded-l-full bg-white shadow-[0_0_3px_rgb(0_0_0/0.7)]" style={{ width }} />
            ))}
        </div>
    );
}

/** Shows off the toggle: it unfolds into a part of the rail, a bulge runs along it, and it folds up again. */
function Ripple({ zoom, onEnd }: { zoom: number; onEnd: () => void }) {
    const [start] = React.useState(zoom);
    const bulge = useMotionValue(start);

    React.useEffect(() => {
        const run = animate(bulge, [start, start + RIPPLE_REACH, start - RIPPLE_REACH, start], {
            duration: RIPPLE_SECONDS,
            ease: "easeInOut",
            onComplete: onEnd,
        });
        return () => run.stop();
    }, [bulge, start, onEnd]);

    return (
        <motion.div
            data-slot="map-edge-zoom-ripple"
            className="absolute top-[60%] right-0"
            style={{ "--level": bulge } as MotionStyle}
            initial={{ opacity: 0, scaleY: 0.2 }}
            animate={{ opacity: 1, scaleY: 1, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, scaleY: 0.2, transition: { duration: 0.25, ease: "easeIn" } }}
        >
            <RailMarks y={0} zoom={start} from={start - RIPPLE_RAIL} to={start + RIPPLE_RAIL} />
        </motion.div>
    );
}

interface DragRailProps {
    /** Where the drag began, and the zoom that belongs there. The rest of the rail follows from that. */
    y: number;
    zoom: number;
    level: MotionValue<number>;
    notch: number;
}

/** The rail at the thumb, with the creature above it. */
function DragRail({ y, zoom, level, notch }: DragRailProps) {
    const creatureY = `calc(${y + zoom * PX_PER_ZOOM_LEVEL - CREATURE_LIFT_PX}px - var(--level) * ${PX_PER_ZOOM_LEVEL}px)`;

    return (
        <motion.div
            data-slot="map-edge-zoom-rail"
            className="absolute inset-y-0 right-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.12 } }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: "easeIn" } }}
        >
            <RailMarks y={y} zoom={zoom} from={MAP_ZOOM.min} to={MAP_ZOOM.max} />
            <div className="absolute top-0 right-6" style={{ transform: `translateY(max(${CREATURE_MIN_Y}px, ${creatureY}))` }}>
                <Creature level={level} notch={notch} />
            </div>
        </motion.div>
    );
}

/** The zoom levels along the edge, with `zoom` at the height `y`. They bulge at `--level`. */
function RailMarks({ y, zoom: startZoom, from, to }: { y: number; zoom: number; from: number; to: number }) {
    /** Where zoom 0 would be. */
    const base = y + startZoom * PX_PER_ZOOM_LEVEL;

    return (
        <>
            {/* Shade, so the marks can be read on snow too */}
            <div
                className="absolute right-0 w-14 bg-linear-to-l from-black/60 to-transparent [mask-image:linear-gradient(transparent,black_15%,black_85%,transparent)]"
                style={{ top: base - (to + 1.5) * PX_PER_ZOOM_LEVEL, height: (to - from + 3) * PX_PER_ZOOM_LEVEL }}
            />
            {RAIL_MARKS.filter((zoom) => zoom >= from && zoom <= to).map((zoom) => (
                <RailMark
                    key={zoom}
                    zoom={zoom}
                    y={base - zoom * PX_PER_ZOOM_LEVEL}
                    delay={Math.min(Math.abs(zoom - startZoom), 6) * MARK_STAGGER_MS}
                />
            ))}
        </>
    );
}

/** A mark on the rail. The closer the finger is, the longer it gets and the further it moves out. */
function RailMark({ zoom, y, delay }: { zoom: number; y: number; delay: number }) {
    const isNotch = Number.isInteger(zoom);

    return (
        <div
            className="absolute right-0 animate-in duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] fill-mode-backwards fade-in-0 slide-in-from-right-4 motion-reduce:animate-none"
            style={
                {
                    top: y,
                    animationDelay: `${delay}ms`,
                    "--away": `max(var(--level) - ${zoom}, ${zoom} - var(--level))`,
                    "--near": "max(0, 1 - var(--away) / 2.4)",
                    "--swell": "calc(var(--near) * var(--near) * (3 - 2 * var(--near)))",
                } as React.CSSProperties
            }
        >
            <div
                className={cn("origin-right rounded-full bg-white shadow-[0_0_3px_rgb(0_0_0/0.7)]", isNotch ? "h-[3px] w-2.5" : "h-0.5 w-1.5")}
                style={{
                    opacity: `calc(${isNotch ? 0.65 : 0.4} + 0.35 * var(--swell))`,
                    transform: `translate(calc(var(--swell) * -${BULGE_PX}px), -50%) scaleX(calc(1 + 0.9 * var(--swell)))`,
                }}
            />
        </div>
    );
}

/** Who lives at this height, as a sticker. Leans into the movement. */
function Creature({ level, notch }: { level: MotionValue<number>; notch: number }) {
    const reducedMotion = useReducedMotion();
    const speed = useVelocity(level);
    const lean = useSpring(
        useTransform(speed, [-14, 14], reducedMotion ? [0, 0] : [-MAX_LEAN, MAX_LEAN]),
        { stiffness: 260, damping: 16 },
    );
    const tier = zoomTier(notch);

    return (
        <motion.div data-slot="map-edge-zoom-creature" className="size-10 origin-bottom-right" style={{ rotate: lean, y: "-50%" }}>
            <ZoomTierIcon
                key={tier.id}
                tier={tier.id}
                className="size-full origin-bottom-right animate-in duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] fade-in-0 zoom-in-50 motion-reduce:animate-none"
            />
        </motion.div>
    );
}
