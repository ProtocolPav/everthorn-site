import React from "react";
import { EyeIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import type { OnlineMember } from "@/api/nexuscore/model";
import { useMapInteraction } from "@/components/features/map/core/map-interaction-context.tsx";
import { playerMarkerId } from "@/components/features/map/lib/player-marker-id.ts";

/** Says which player the map is following, and lets go of them. */
export function FollowPill({ players }: { players: OnlineMember[] }) {
    const { selectedId, select } = useMapInteraction();
    const reducedMotion = useReducedMotion();
    const player = players.find((online) => playerMarkerId(online) === selectedId);
    const following = !!player;

    React.useEffect(() => {
        if (!following) return;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !event.defaultPrevented) select(null);
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [following, select]);

    return (
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-14">
            <AnimatePresence>
                {player && (
                    <motion.div
                        data-slot="map-follow-pill"
                        className="pointer-events-auto flex h-10 min-w-0 items-center gap-2 rounded-xl border border-white/20 bg-background/75 pr-1 pl-3 text-white shadow-xl backdrop-blur-sm"
                        initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
                        animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] } }}
                        exit={{ opacity: 0, y: reducedMotion ? 0 : 8, transition: { duration: 0.14, ease: "easeIn" } }}
                    >
                        <EyeIcon weight="fill" className="size-4 shrink-0" />
                        <span className="truncate font-minecraft-seven text-sm leading-none">Following {player.whitelist}</span>
                        <button
                            type="button"
                            aria-label={`Stop following ${player.whitelist}`}
                            onClick={() => select(null)}
                            className="flex size-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95"
                        >
                            <XIcon weight="bold" className="size-4" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
