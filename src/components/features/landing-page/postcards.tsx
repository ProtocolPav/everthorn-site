import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { motion, type PanInfo } from "motion/react";

import { BlockButton } from "@/components/features/landing-page/block-button.tsx";
import { PLANKS } from "@/components/features/landing-page/config/materials.ts";
import { POSTCARDS } from "@/components/features/landing-page/config/postcards.ts";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";
import { haptic } from "@/lib/haptics.ts";
import { cn } from "@/lib/utils.ts";

/** How far or how fast a card has to be thrown to leave the top of the pile. */
const THROW_DISTANCE = 110;
const THROW_SPEED = 480;
const COUNT = POSTCARDS.length;

/** Pictures from past events on a table: throw the top one aside, or use the buttons, to see the next. */
function Postcards() {
    const still = useReducedMotion();
    /** How many cards have been moved on; the top card is this one, counted round and round. */
    const [turned, setTurned] = useState(0);
    const top = ((turned % COUNT) + COUNT) % COUNT;

    const drop = (_: unknown, { offset, velocity }: PanInfo) => {
        if (Math.hypot(offset.x, offset.y) < THROW_DISTANCE && Math.hypot(velocity.x, velocity.y) < THROW_SPEED) return;
        haptic("tick");
        setTurned((n) => n + 1);
    };

    return (
        <section data-slot="postcards" className="relative overflow-hidden py-[16svh] text-white" style={PLANKS}>
            <div className="grid items-center gap-12 px-5 [image-rendering:auto] wide:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] wide:gap-[6vw] wide:px-[6vw]">
                <div className="space-y-5">
                    <h2 className="font-minecraft-ten text-[40px] leading-none md:text-[48px] lg:text-[60px] short:text-[30px]">Wish you were here</h2>
                    <p className="text-[17px] leading-relaxed text-white/85 short:text-[15px] short:leading-snug">
                        A few postcards from past events. There's room for you in the next group photo.
                    </p>
                    <div className="flex gap-3">
                        <BlockButton aria-label="Previous postcard" className="px-4" onClick={() => setTurned((n) => n - 1)}>
                            <CaretLeftIcon weight="bold" className="size-5" />
                        </BlockButton>
                        <BlockButton aria-label="Next postcard" className="px-4" onClick={() => setTurned((n) => n + 1)}>
                            <CaretRightIcon weight="bold" className="size-5" />
                        </BlockButton>
                    </div>
                    <p className="sr-only" aria-live="polite">
                        {POSTCARDS[top].title}. {POSTCARDS[top].message}
                    </p>
                </div>

                <div className="relative mx-auto aspect-[16/11.6] w-full max-w-[46rem]">
                    {POSTCARDS.map(({ image, alt, title, message, event, tilt }, i) => {
                        const depth = (i - top + COUNT) % COUNT;
                        const isTop = depth === 0;
                        return (
                            <motion.article
                                key={image}
                                aria-hidden={!isTop}
                                drag={isTop}
                                dragSnapToOrigin
                                dragElastic={0.9}
                                onDragEnd={drop}
                                initial={false}
                                animate={{ rotate: isTop ? tilt * 0.35 : tilt, y: Math.min(depth, 3) * 9, scale: 1 - Math.min(depth, 3) * 0.02 }}
                                whileDrag={{ scale: 1.03, cursor: "grabbing" }}
                                transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
                                style={{ zIndex: COUNT - depth }}
                                className={cn(
                                    "absolute inset-0 flex touch-pan-y flex-col overflow-hidden bg-[#f6efe2] p-2.5 text-[#2a1b42] shadow-[0_3px_0_#cfc3ad,0_14px_30px_rgba(8,4,16,0.45)] select-none md:p-4",
                                    isTop ? "cursor-grab" : "pointer-events-none",
                                )}
                            >
                                <img src={image} alt={isTop ? alt : ""} loading="lazy" draggable={false} className="min-h-0 w-full flex-1 bg-[#d8ccb8] object-cover" />
                                <div className="flex items-end justify-between gap-4 px-1 pt-2.5 md:pt-3.5">
                                    <div>
                                        <h3 className="font-minecraft-seven text-[17px] leading-tight md:text-[22px] short:text-[15px]">{title}</h3>
                                        <p className="text-[14px] leading-snug text-[#5b4a72] md:text-[17px] short:text-[12px]">{message}</p>
                                    </div>
                                    <Link
                                        to="/events/$slug"
                                        params={{ slug: event }}
                                        tabIndex={isTop ? 0 : -1}
                                        draggable={false}
                                        className="shrink-0 font-minecraft-seven text-[14px] underline underline-offset-4 outline-none hover:text-[#7a4fd0] focus-visible:ring-2 focus-visible:ring-[#7a4fd0] md:text-[16px] short:text-[12px]"
                                    >
                                        What happened
                                    </Link>
                                </div>
                            </motion.article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export { Postcards };
