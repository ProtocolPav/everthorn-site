import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useInView, useMotionValueEvent, useScroll } from "motion/react";

import { ChunkPicture } from "@/components/features/landing-page/chunk-picture.tsx";
import { BUILDS } from "@/components/features/landing-page/config/builds.ts";
import { PASTELS } from "@/components/features/landing-page/config/town-tiles.ts";
import { cn } from "@/lib/utils.ts";

/** Real places, full screen. Scrolling walks from one to the next; the list of names jumps straight to one. */
function BuildGallery() {
    const walk = useRef<HTMLElement>(null);
    const [shown, setShown] = useState(0);
    const near = useInView(walk, { once: true, margin: "0px 0px -35% 0px" });
    const { scrollYProgress } = useScroll({ target: walk, offset: ["start start", "end end"] });
    useMotionValueEvent(scrollYProgress, "change", (progress) => {
        setShown(Math.min(BUILDS.length - 1, Math.max(0, Math.floor(progress * BUILDS.length))));
    });

    const visit = (i: number) => {
        if (!walk.current) return;
        const top = walk.current.getBoundingClientRect().top + window.scrollY;
        const length = walk.current.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + ((i + 0.5) / BUILDS.length) * length, behavior: "instant" });
    };

    const build = BUILDS[shown];
    return (
        <section ref={walk} data-slot="build-gallery" className="relative h-[360svh]">
            <div className="sticky top-0 h-svh overflow-hidden">
                <ChunkPicture src={build.image} alt={build.alt} active={near} className="absolute inset-0" />
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(12,8,24,0.62),transparent_34%,transparent_58%,rgba(12,8,24,0.82))]" />
                <div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(to_left,rgba(12,8,24,0.6),transparent_36%)] wide:block" />

                <div className="absolute inset-0 flex flex-col justify-between px-5 pt-[calc(var(--navbar-height)+2rem)] pb-7 text-white wide:px-[6vw] wide:pb-12 short:pt-[calc(var(--navbar-height)+1rem)] short:pb-4">
                    <h2 className="max-w-[14ch] font-minecraft-ten text-[34px] leading-[1.02] md:text-[56px] short:text-[26px]">
                        That was the toy version. This is the real one.
                    </h2>

                    <div className="flex items-end justify-between gap-10">
                        <div className="w-full max-w-[30rem] space-y-3">
                            <p className="font-minecraft-ten text-[26px] leading-tight wide:hidden">{build.name}</p>
                            <p className="min-h-[3.2em] text-[18px] leading-relaxed md:text-[20px] wide:min-h-0 short:text-[15px] short:leading-snug">{build.caption}</p>
                            <Link
                                to="/wiki/$slug"
                                params={{ slug: build.wiki }}
                                className="inline-block font-minecraft-seven text-[16px] underline underline-offset-4 hover:text-[#e2b8ff]"
                            >
                                Read about {build.name}
                            </Link>
                            <div className="flex pt-2 wide:hidden">
                                {BUILDS.map(({ name }, i) => (
                                    <button key={name} type="button" aria-label={name} aria-current={i === shown} onClick={() => visit(i)} className="grid h-11 flex-1 cursor-pointer place-items-center">
                                        <span className={cn("block size-4 border-2 border-black/70 bg-white/45", i === shown && "size-6")} style={i === shown ? { backgroundColor: PASTELS[i] } : undefined} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <ul className="hidden shrink-0 text-right wide:block">
                            {BUILDS.map(({ name }, i) => (
                                <li key={name}>
                                    <button
                                        type="button"
                                        aria-current={i === shown}
                                        onClick={() => visit(i)}
                                        className={cn(
                                            "inline-flex cursor-pointer items-center gap-4 py-1 font-minecraft-ten text-[clamp(18px,min(2.1vw,4svh),32px)] leading-tight short:py-0.5 short:text-[15px] outline-none hover:text-white focus-visible:underline",
                                            i === shown ? "text-white" : "text-white/60",
                                        )}
                                    >
                                        {name}
                                        <span className="size-4 border-2 border-black/60 transition-transform duration-200" style={{ backgroundColor: PASTELS[i], transform: i === shown ? "scale(1.5)" : "scale(0.6)" }} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}

export { BuildGallery };
