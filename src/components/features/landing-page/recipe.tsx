import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { motion, useInView } from "motion/react";

import { BlockButton } from "@/components/features/landing-page/block-button.tsx";
import { BlockIcon } from "@/components/features/landing-page/block-icon.tsx";
import { DIRT } from "@/components/features/landing-page/config/materials.ts";
import { INGREDIENTS, JOINING_STEPS } from "@/components/features/landing-page/config/recipe.ts";
import { PixelArt } from "@/components/features/landing-page/pixel-art.tsx";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";
import { cn } from "@/lib/utils.ts";

const SLOT = "relative grid place-items-center bg-[#8d849e] shadow-[inset_3px_3px_0_#4b4359,inset_-3px_-3px_0_#fbf6ff]";
/** Items drop into the grid one after another, then the arrow fills, then the result appears. */
const ITEM_DELAY = 0.16;
const ARROW_DELAY = ITEM_DELAY * INGREDIENTS.length + 0.25;

/** The crafting table with everything you need already in it. */
function CraftingTable({ lit, onLight }: { lit: number | null; onLight: (i: number | null) => void }) {
    const table = useRef<HTMLDivElement>(null);
    const seen = useInView(table, { once: true, amount: 0.6 });
    const still = useReducedMotion();
    const shown = seen || still;
    const drop = (delay: number) => (still ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 20, delay });

    return (
        <div
            ref={table}
            aria-hidden
            data-slot="crafting-table"
            className="w-fit bg-[#cdc4da] p-4 text-[#3c3450] shadow-[0_0_0_3px_#0c0714,inset_4px_4px_0_#fff,inset_-4px_-4px_0_#7a7090] md:p-7"
        >
            <p className="pb-3 font-minecraft-seven text-[17px] md:text-[19px]">Crafting</p>
            <div className="flex items-center gap-3 md:gap-7">
                <div className="grid grid-cols-3">
                    {Array.from({ length: 9 }, (_, cell) => {
                        const i = INGREDIENTS.findIndex((ingredient) => ingredient.cell === cell);
                        const picture = INGREDIENTS[i]?.picture;
                        return (
                            <div
                                key={cell}
                                className={cn(SLOT, "size-[62px] md:size-[84px]", i >= 0 && lit === i && "bg-[#b9aed0]")}
                                onPointerEnter={() => onLight(i >= 0 ? i : null)}
                                onPointerLeave={() => onLight(null)}
                            >
                                {picture ? (
                                    <motion.span initial={false} animate={shown ? { y: 0, opacity: 1 } : { y: -70, opacity: 0 }} transition={drop(i * ITEM_DELAY)}>
                                        {picture === "grass" ? (
                                            <BlockIcon block={{ top: "grass_top", side: "grass_side" }} size={48} className="md:scale-120" />
                                        ) : (
                                            <PixelArt picture={picture} className="size-10 md:size-14" />
                                        )}
                                    </motion.span>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
                <svg viewBox="0 0 22 16" shapeRendering="crispEdges" className="w-9 shrink-0 md:w-16">
                    <path d="M0 6h13V1h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-2v-5H0z" fill="#8d849e" />
                    <motion.path
                        d="M0 6h13V1h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-2v-5H0z"
                        fill="#fff"
                        initial={false}
                        animate={{ clipPath: shown ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)" }}
                        transition={still ? { duration: 0 } : { duration: 0.6, delay: ARROW_DELAY, ease: "linear" }}
                    />
                </svg>
                <div className={cn(SLOT, "size-[74px] shrink-0 md:size-[112px]")}>
                    <motion.span initial={false} animate={shown ? { scale: 1, opacity: 1 } : { scale: 0.3, opacity: 0 }} transition={drop(ARROW_DELAY + 0.6)}>
                        <BlockIcon block={{ top: "hair_7", side: "face_7", shade: "hair_7" }} size={58} className="md:scale-135" />
                    </motion.span>
                </div>
            </div>
        </div>
    );
}

/** What you need, what happens after you apply, and the way to do it. */
function Recipe() {
    const [lit, setLit] = useState<number | null>(null);
    return (
        <section data-slot="recipe" className="relative py-[16svh] text-white" style={DIRT}>
            <div className="px-5 [image-rendering:auto] wide:px-[6vw]">
                <h2 className="max-w-[16ch] font-minecraft-ten text-[40px] leading-none md:text-[64px]">The recipe for a neighbour</h2>
                <div className="grid gap-10 pt-10 wide:pt-14 wide:lg:grid-cols-[auto_1fr] wide:lg:items-center wide:lg:gap-[5vw]">
                    <CraftingTable lit={lit} onLight={setLit} />
                    <ul className="max-w-[34rem]">
                        {INGREDIENTS.map(({ name, text }, i) => (
                            <li
                                key={name}
                                onPointerEnter={() => setLit(i)}
                                onPointerLeave={() => setLit(null)}
                                className={cn("-mx-3 px-3 py-2.5", lit === i && "bg-white/10")}
                            >
                                <h3 className="font-minecraft-seven text-[19px] leading-snug">{name}</h3>
                                <p className="text-[16px] leading-relaxed text-white/80">{text}</p>
                            </li>
                        ))}
                    </ul>
                </div>

                <h3 className="pt-[12svh] font-minecraft-ten text-[28px] leading-tight md:text-[36px]">What happens after you apply</h3>
                <ol className="grid gap-x-8 gap-y-7 pt-7 md:grid-cols-2 xl:grid-cols-4">
                    {JOINING_STEPS.map(({ title, text }, i) => (
                        <li key={title} className="space-y-2 border-t-[3px] border-white/25 pt-4">
                            <h4 className="font-minecraft-seven text-[19px]">
                                {i + 1}. {title}
                            </h4>
                            <p className="text-[16px] leading-relaxed text-white/80">{text}</p>
                        </li>
                    ))}
                </ol>
                <div className="flex flex-wrap items-center gap-4 pt-10">
                    <BlockButton asChild tone="pastel" size="lg">
                        <Link to="/apply">Apply to join</Link>
                    </BlockButton>
                    <Link to="/guidelines" className="font-minecraft-seven text-[16px] underline underline-offset-4 hover:text-[#e2b8ff]">
                        Read the guidelines first
                    </Link>
                </div>
            </div>
        </section>
    );
}

export { Recipe };
