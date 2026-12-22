import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

import { BlockIcon } from "@/components/features/landing-page/block-icon.tsx";
import { HOTBAR } from "@/components/features/landing-page/config/hotbar.ts";
import { useTown } from "@/components/features/landing-page/town/town-context.ts";
import { cn } from "@/lib/utils.ts";

/** Pick a block, then place it in the town. Number keys work too, and Enter places one for you. */
function Hotbar({ className }: { className?: string }) {
    const { slot, pickSlot, line, placeAnywhere, ready } = useTown();

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
            const number = Number(event.key);
            if (typing || event.metaKey || event.ctrlKey || event.altKey || !(number >= 1 && number <= HOTBAR.length)) return;
            pickSlot(number - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [pickSlot]);

    return (
        <div data-slot="hotbar" className={cn("flex flex-col items-center gap-2 transition-[opacity,visibility] duration-500 md:items-end", !ready && "invisible opacity-0", className)}>
            <p aria-live="polite" className="h-6 font-minecraft-seven text-[15px] text-white [text-shadow:0_2px_0_rgba(0,0,0,0.6)] md:text-[17px] short:sr-only">
                <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={line} className="inline-block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
                        {line}
                    </motion.span>
                </AnimatePresence>
            </p>
            <div role="group" aria-label="Block to place" className="pointer-events-auto flex border-2 border-black bg-black/50">
                {HOTBAR.map((block, i) => (
                    <button
                        key={block.block}
                        type="button"
                        aria-pressed={i === slot}
                        aria-label={block.label}
                        title={block.label}
                        onClick={(event) => {
                            pickSlot(i);
                            // A click made with the keyboard has no pointer to place with, so it places one too.
                            if (event.detail === 0) placeAnywhere(i);
                        }}
                        className={cn(
                            "relative grid size-10 cursor-pointer place-items-center outline-none md:size-12 short:size-8",
                            "shadow-[inset_2px_2px_0_rgba(255,255,255,0.12),inset_-2px_-2px_0_rgba(0,0,0,0.35)] hover:bg-white/15",
                            "focus-visible:z-20 focus-visible:bg-white/25 focus-visible:shadow-[0_0_0_3px_#e2b8ff,0_0_0_5px_#000]",
                            i === slot && "z-10 shadow-[0_0_0_3px_#fff,0_0_0_5px_#000]",
                        )}
                    >
                        <BlockIcon block={block} className="md:scale-115 short:scale-80" />
                    </button>
                ))}
            </div>
        </div>
    );
}

export { Hotbar };
