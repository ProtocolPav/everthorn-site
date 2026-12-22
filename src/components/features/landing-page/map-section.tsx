import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

import { BlockButton } from "@/components/features/landing-page/block-button.tsx";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";

/** The world map, held up to your face the way the game does it: the lower you scroll, the higher it comes. */
function MapSection() {
    const still = useReducedMotion();
    const section = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end end"] });
    // A little behind the scroll, like the hand in the game trails behind the camera.
    const raised = useSpring(scrollYProgress, { stiffness: 120, damping: 18, mass: 0.6 });
    const y = useTransform(raised, [0.1, 1], ["70%", "0%"]);
    const rotate = useTransform(raised, [0.1, 1], [8, 0]);

    return (
        <section ref={section} data-slot="map-section" className="relative flex min-h-svh flex-col overflow-hidden bg-[linear-gradient(#0c0818,#1d1740_70%,#2b2258)] pt-[14svh] text-white short:pt-[calc(var(--navbar-height)+1.5rem)]">
            <div className="relative z-10 grid gap-6 px-5 wide:grid-cols-2 wide:items-end wide:lg:grid-cols-[1fr_minmax(0,26rem)] wide:px-[6vw]">
                <h2 className="font-minecraft-ten text-[44px] leading-[0.95] md:text-[56px] lg:text-[84px] short:text-[36px]">Get properly lost</h2>
                <div className="space-y-5">
                    <p className="text-[17px] leading-relaxed text-white/85 short:text-[15px] short:leading-snug">
                        The world map shows every town, farm and shop, and who's out there right now. The border sits 2,000 blocks out,
                        so even the hermits are neighbours.
                    </p>
                    <BlockButton asChild>
                        <Link to="/map">Open the world map</Link>
                    </BlockButton>
                </div>
            </div>
            <motion.div style={still ? { y: 0, rotate: 0 } : { y, rotate }} className="pointer-events-none mt-auto w-[190vw] shrink-0 max-w-[1500px] self-center pt-8 will-change-transform wide:w-[min(100vw,135svh)] wide:pt-4">
                <img
                    src="/landing/map-hands.png"
                    alt="Two hands holding up a map of Everthorn, with a river, a town and place names on it"
                    width={1500}
                    height={850}
                    loading="lazy"
                    className="block w-full"
                />
            </motion.div>
        </section>
    );
}

export { MapSection };
