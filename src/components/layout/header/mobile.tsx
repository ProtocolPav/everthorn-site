import * as React from "react";
import { Link } from "@tanstack/react-router";
import { CaretDownIcon, YoutubeLogoIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { DiscordButton } from "@/components/features/discord-button/discord.tsx";
import { Button } from "@/components/ui/button";
import { navigationItems } from "@/config/navigation.ts";
import { cn } from "@/lib/utils";
import { BarGlass, HEADER_BUTTON, HomeLink } from "./header-parts";
import { JoinLink } from "./join-link";
import { LiveDot } from "./live-dot";
import { NavIcon } from "./nav-icon";
import type { HeaderBarProps } from "./types";
import { AllPagesLink, RandomPageLink, WikiCategoryLinks, WritePageLink } from "./wiki-menu";

/** The id of the part of the page the open menu covers (`routes/_main.tsx`). */
export const PAGE_ID = "page";
/** Where the desktop bar takes over: Tailwind's `md`. */
const DESKTOP_QUERY = "(min-width: 48rem)";

const ROW =
    "group/nav flex min-h-14.5 w-full cursor-pointer items-center gap-4 rounded-xl px-3.5 text-left text-[22px] leading-tight text-foreground/85 outline-none transition-[background-color,scale] duration-150 select-none active:scale-98 active:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset data-[status=active]:text-foreground";
const FOLD_TILE = "h-13 min-w-0 gap-2.5 bg-foreground/5 px-2 text-[clamp(14.5px,4.2vw,16px)]";

/** Keeps the page behind the open menu still and out of reach, and closes the menu on Esc or a wide screen. */
function useCoverPage(isOpen: boolean, close: () => void) {
    const onClose = React.useEffectEvent(close);

    React.useEffect(() => {
        if (!isOpen) return;
        const page = document.getElementById(PAGE_ID);
        const wide = window.matchMedia(DESKTOP_QUERY);
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        const onWiden = () => onClose();

        document.body.style.overflow = "hidden";
        page?.setAttribute("inert", "");
        document.addEventListener("keydown", onKeyDown);
        wide.addEventListener("change", onWiden);
        return () => {
            document.body.style.overflow = "";
            page?.removeAttribute("inert");
            document.removeEventListener("keydown", onKeyDown);
            wide.removeEventListener("change", onWiden);
        };
    }, [isOpen]);
}

/** The Wiki row. The whole row unfolds the wiki's links under it; it starts unfolded on a wiki page. */
function WikiGroup({ isCurrent, canWrite, onNavigate }: { isCurrent: boolean; canWrite: boolean; onNavigate: () => void }) {
    const reducedMotion = useReducedMotion();
    const foldId = React.useId();
    const groupRef = React.useRef<HTMLDivElement>(null);
    const [isOpen, setIsOpen] = React.useState(isCurrent);
    const [wasTapped, setWasTapped] = React.useState(false);
    const item = navigationItems.find(({ id }) => id === "wiki")!;

    return (
        <div
            ref={groupRef}
            data-slot="wiki-group"
            className={cn("scroll-my-2 rounded-2xl transition-colors duration-250", isOpen && "bg-foreground/6")}
        >
            <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={foldId}
                data-status={isOpen || isCurrent ? "active" : undefined}
                className={cn(ROW, isCurrent && !isOpen && "bg-foreground/10")}
                onClick={() => {
                    setWasTapped(true);
                    setIsOpen(!isOpen);
                }}
            >
                <NavIcon icon={item.icon} className="size-6.5" />
                {item.label}
                <CaretDownIcon
                    weight="bold"
                    className={cn(
                        "mr-1.5 ml-auto size-4 transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                        isOpen && "rotate-180",
                    )}
                />
            </button>

            <motion.div
                id={foldId}
                inert={!isOpen}
                className="overflow-hidden"
                initial={false}
                animate={{ height: isOpen ? "auto" : 0 }}
                transition={
                    reducedMotion ? { duration: 0 } : isOpen ? { duration: 0.3, ease: [0.16, 1, 0.3, 1] } : { duration: 0.16, ease: "easeIn" }
                }
                onAnimationComplete={() => {
                    // On a short phone the last links may still be below the edge
                    if (isOpen && wasTapped) groupRef.current?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
                }}
            >
                <div
                    className={cn(
                        "grid grid-cols-2 gap-1 px-2 pt-0.5 pb-2",
                        wasTapped &&
                            isOpen &&
                            "*:animate-in *:duration-300 *:fill-mode-backwards *:fade-in-0 *:slide-in-from-top-2.5 motion-reduce:*:animate-none [&>*:nth-child(n+3)]:delay-30 [&>*:nth-child(n+5)]:delay-60 [&>*:nth-child(n+7)]:delay-90 [&>*:nth-child(n+9)]:delay-120",
                    )}
                >
                    <AllPagesLink className={FOLD_TILE} onNavigate={onNavigate} />
                    <RandomPageLink className={FOLD_TILE} onNavigate={onNavigate} />
                    <WikiCategoryLinks className={FOLD_TILE} onNavigate={onNavigate} />
                    {canWrite && <WritePageLink className={cn(FOLD_TILE, "col-span-2")} onNavigate={onNavigate} />}
                </div>
            </motion.div>
        </div>
    );
}

/** The header on phones: a glass bar that grows into a full-screen menu. */
export function Mobile({ docked, section, liveEvent, member }: HeaderBarProps) {
    const { isCM, isMember, isLoading } = member;
    const menuId = React.useId();
    const burgerRef = React.useRef<HTMLButtonElement>(null);
    const [isOpen, setIsOpen] = React.useState(false);
    const close = () => setIsOpen(false);

    useCoverPage(isOpen, () => {
        close();
        burgerRef.current?.focus();
    });

    const items = navigationItems.filter((item) => !item.admin || isCM);
    const rowMotion = (index: number) => ({
        className: "animate-in fade-in-0 slide-in-from-top-3.5 fill-mode-backwards duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none",
        style: { animationDelay: `${40 + index * 28}ms` },
    });

    return (
        <div
            data-slot="mobile-bar"
            className={cn(
                "absolute isolate flex flex-col overflow-hidden motion-reduce:transition-none md:hidden",
                docked || isOpen ? "inset-x-0 top-0 rounded-none" : "inset-x-2 top-(--navbar-float) rounded-xl",
                // Opens softly, closes decisively
                isOpen
                    ? "h-dvh transition-[height,inset,border-radius] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    : "h-(--navbar-height) transition-[height,inset,border-radius] duration-200 ease-[cubic-bezier(0.4,0,0.6,1)]",
            )}
        >
            <BarGlass docked={docked || isOpen} solid={isOpen} className={isOpen ? "border-transparent bg-navbar-glass/97" : undefined} />

            <div
                className={cn(
                    "flex h-(--navbar-height) shrink-0 items-center gap-1.5 transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                    docked || isOpen ? "px-3.5" : "px-1.5",
                )}
            >
                <HomeLink onClick={close} />
                <div className="ml-auto">
                    <DiscordButton className={cn(HEADER_BUTTON, "h-11")} />
                </div>
                <button
                    ref={burgerRef}
                    type="button"
                    aria-label={isOpen ? "Close menu" : "Menu"}
                    aria-expanded={isOpen}
                    aria-controls={menuId}
                    className="relative size-11 cursor-pointer rounded-lg outline-none transition-transform duration-150 active:scale-90 focus-visible:ring-2 focus-visible:ring-foreground/70"
                    onClick={() => setIsOpen(!isOpen)}
                >
                    {[isOpen ? "rotate-45" : "-translate-y-1", isOpen ? "-rotate-45" : "translate-y-1"].map((pose, i) => (
                        <span
                            key={i}
                            className={cn(
                                "absolute top-[21px] left-3 h-0.5 w-5 rounded-full bg-foreground transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
                                pose,
                            )}
                        />
                    ))}
                </button>
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div id={menuId} className="flex min-h-0 flex-1 flex-col" exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                        <nav aria-label="Main" className="flex-1 scrollbar-hide space-y-1 overflow-y-auto overscroll-contain px-3 py-2.5">
                            {items.map((item, index) => (
                                <div key={item.id} {...rowMotion(index)}>
                                    {item.id === "wiki" ? (
                                        <WikiGroup isCurrent={section === "wiki"} canWrite={isMember} onNavigate={close} />
                                    ) : (
                                        <Link
                                            to={item.href}
                                            activeOptions={{ exact: item.id === "home" }}
                                            className={cn(ROW, "data-[status=active]:bg-foreground/10")}
                                            onClick={close}
                                        >
                                            <NavIcon icon={item.icon} className="size-6.5" />
                                            <span className="min-w-0">
                                                {item.label}
                                                {item.id === "events" && liveEvent && (
                                                    <span className="mt-0.5 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
                                                        <LiveDot />
                                                        <span className="truncate">{liveEvent.title} is on now</span>
                                                    </span>
                                                )}
                                            </span>
                                        </Link>
                                    )}
                                </div>
                            ))}
                        </nav>

                        <div className="shrink-0 border-t border-foreground/10">
                            <div
                                style={rowMotion(items.length).style}
                                className={cn(rowMotion(items.length).className, "grid grid-cols-2 gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]")}
                            >
                                {!isLoading && !isMember && <JoinLink className="col-span-2 h-13 text-[17px]" onClick={close} />}
                                <Button asChild variant="ghost" className={cn(HEADER_BUTTON, "h-12")}>
                                    <Link to="/youtube" target="_blank" rel="noreferrer">
                                        <YoutubeLogoIcon weight="fill" className="size-5" />
                                        YouTube
                                    </Link>
                                </Button>
                                <Button asChild variant="ghost" className={cn(HEADER_BUTTON, "h-12")}>
                                    <Link to="/support" target="_blank" rel="noreferrer">
                                        <img src="https://cdn.everthorn.net/img/kofi_symbol.svg" alt="" className="size-5" />
                                        Feed Thorny
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
