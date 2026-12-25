import * as React from "react";
import { Link } from "@tanstack/react-router";
import { CaretDownIcon, YoutubeLogoIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { ExpandingPanel } from "@/components/common/expanding-panel.tsx";
import { DiscordButton } from "@/components/features/discord-button/discord.tsx";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { navigationItems, type NavId } from "@/config/navigation.ts";
import { useExpandingBar } from "@/hooks/use-expanding-bar.ts";
import { cn } from "@/lib/utils";
import { EventsMenu } from "./events-menu";
import { BarGlass, HEADER_BUTTON, HomeLink } from "./header-parts";
import { JoinLink } from "./join-link";
import { LiveDot } from "./live-dot";
import { NavIcon } from "./nav-icon";
import type { HeaderBarProps } from "./types";
import { WikiMenu } from "./wiki-menu";

type MenuId = Extract<NavId, "wiki" | "events">;

/** The items that open a menu, from left to right. */
const MENUS: readonly MenuId[] = ["wiki", "events"];
const getMenu = (id: NavId) => MENUS.find((menu) => menu === id) ?? null;

const barItems = navigationItems.filter((item) => item.inBar);

const SOCIAL_LINKS = [
    {
        to: "/support",
        icon: <img src="https://cdn.everthorn.net/img/kofi_symbol.svg" alt="" className="size-5" />,
        label: "Support Everthorn on Ko-fi",
    },
    { to: "/youtube", icon: <YoutubeLogoIcon weight="fill" className="size-5" />, label: "Everthorn on YouTube" },
] as const;

/** The soft plate behind the links. It glides to the item with this id, and fades away when there is none. */
function Highlight({ list, id }: { list: HTMLElement | null; id: NavId | null }) {
    const reducedMotion = useReducedMotion();
    const [box, setBox] = React.useState<{ x: number; width: number } | null>(null);

    React.useLayoutEffect(() => {
        if (!list) return;
        const measure = () => {
            const item = id && list.querySelector<HTMLElement>(`[data-nav-item=${id}]`);
            setBox(item ? { x: item.offsetLeft, width: item.offsetWidth } : null);
        };
        measure();
        // The items change width when the font arrives or the window gets narrow
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        return () => observer.disconnect();
    }, [list, id]);

    return (
        <AnimatePresence initial={false}>
            {box && (
                <motion.span
                    aria-hidden
                    data-slot="nav-highlight"
                    className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-lg bg-foreground/12"
                    initial={{ opacity: 0, ...box }}
                    animate={{ opacity: 1, ...box }}
                    exit={{ opacity: 0 }}
                    transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32, opacity: { duration: 0.15 } }}
                />
            )}
        </AnimatePresence>
    );
}

/**
 * The header on wide screens: a glass bar that is its own menu. Resting the mouse on Wiki or Events grows
 * it downwards; clicking the name goes to the page. A finger can't rest, so its first tap opens the menu.
 */
export function Desktop({ docked, section, now, liveEvent, member }: HeaderBarProps) {
    const { isCM, isMember, isLoading } = member;
    const panelId = React.useId();
    const [list, setList] = React.useState<HTMLElement | null>(null);
    const { openId, close, toggle, barProps, hoverProps } = useExpandingBar<MenuId>();
    const [pointedId, setPointedId] = React.useState<NavId | null>(null);
    const usedFinger = React.useRef(false);
    const focusMenu = React.useRef(false);

    // Opened with the keyboard: go on inside the menu instead of at the next link in the bar
    React.useEffect(() => {
        if (openId && focusMenu.current) document.getElementById(panelId)?.querySelector("a")?.focus({ preventScroll: true });
        focusMenu.current = false;
    }, [openId, panelId]);

    return (
        <div
            {...barProps}
            data-slot="desktop-bar"
            onBlur={(e) => {
                // Tabbing on from the last link leaves the menu
                if (openId && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
            }}
            className={cn(
                "absolute isolate hidden transition-[inset,border-radius] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] md:block motion-reduce:transition-none",
                docked ? "inset-x-0 top-0 rounded-none" : "inset-x-4 top-(--navbar-float) rounded-xl",
            )}
        >
            <BarGlass docked={docked} solid={!!openId} className={openId ? "shadow-2xl" : undefined} />

            <nav
                aria-label="Main"
                className={cn(
                    "flex h-(--navbar-height) items-center gap-3 transition-[padding] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                    docked ? "px-7" : "px-3",
                )}
            >
                <HomeLink onClick={close} />

                <div ref={setList} className="relative isolate" onPointerLeave={() => setPointedId(null)}>
                    <Highlight list={list} id={pointedId ?? openId ?? section} />
                    <ul className="flex">
                        {barItems.map(({ id, href, icon, label }) => {
                            const menu = getMenu(id);
                            const hover = hoverProps(menu);
                            const isOpen = !!menu && openId === menu;

                            return (
                                <li
                                    key={id}
                                    data-nav-item={id}
                                    data-status={isOpen || section === id ? "active" : undefined}
                                    className="group/nav flex items-center text-foreground/80 transition-colors duration-150 hover:text-foreground data-[status=active]:text-foreground"
                                    onPointerEnter={(e) => {
                                        if (e.pointerType === "mouse") setPointedId(id);
                                        hover.onPointerEnter(e);
                                    }}
                                    onPointerLeave={hover.onPointerLeave}
                                    onPointerDown={(e) => {
                                        usedFinger.current = e.pointerType !== "mouse";
                                    }}
                                >
                                    <Link
                                        to={href}
                                        className={cn(
                                            "flex h-10 items-center gap-2 rounded-lg px-3 text-[15px] whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-foreground/70 lg:px-3.5",
                                            menu && "pr-1 lg:pr-1",
                                        )}
                                        onClick={(e) => {
                                            const opensFirst = usedFinger.current && menu && !isOpen;
                                            usedFinger.current = false;
                                            if (!opensFirst) return close();
                                            e.preventDefault();
                                            toggle(menu);
                                        }}
                                    >
                                        <NavIcon icon={icon} className="hidden size-4.5 lg:grid" />
                                        {label}
                                        {id === "events" && liveEvent && (
                                            <>
                                                <LiveDot />
                                                <span className="sr-only">(on now)</span>
                                            </>
                                        )}
                                    </Link>
                                    {menu && (
                                        <button
                                            type="button"
                                            aria-label={`${label} menu`}
                                            aria-expanded={isOpen}
                                            aria-controls={panelId}
                                            className="mr-1.5 grid h-10 w-6 cursor-pointer place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground/70"
                                            onClick={(e) => {
                                                // Enter and Space also click, but with a click count of 0
                                                focusMenu.current = e.detail === 0 && !isOpen;
                                                toggle(menu);
                                            }}
                                        >
                                            <CaretDownIcon
                                                weight="bold"
                                                className={cn(
                                                    "size-3 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                                                    isOpen && "rotate-180",
                                                )}
                                            />
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div className="ml-auto flex items-center gap-2">
                    {SOCIAL_LINKS.map(({ to, icon, label }) => (
                        <Tooltip key={to}>
                            <TooltipTrigger asChild>
                                <Button asChild size="icon-lg" variant="ghost" className="hidden rounded-lg active:scale-95 lg:inline-flex">
                                    <Link to={to} target="_blank" rel="noreferrer" aria-label={label}>
                                        {icon}
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{label}</TooltipContent>
                        </Tooltip>
                    ))}
                    {isCM && (
                        <Button asChild variant="ghost" className={HEADER_BUTTON}>
                            <Link to="/admin">Admin</Link>
                        </Button>
                    )}
                    <DiscordButton className={HEADER_BUTTON} />
                    {/* Keeps its place until it's known who is visiting, so Login doesn't jump aside */}
                    {!isMember && <JoinLink className={isLoading ? "invisible" : undefined} />}
                </div>
            </nav>

            <ExpandingPanel id={panelId} openId={openId} order={MENUS} className="rounded-t-none rounded-b-xl">
                {(menu) => (
                    <div className={cn("pt-2 pb-4 transition-[padding] duration-350", docked ? "px-7" : "px-3")}>
                        {menu === "wiki" ? <WikiMenu canWrite={isMember} onNavigate={close} /> : <EventsMenu now={now} onNavigate={close} />}
                    </div>
                )}
            </ExpandingPanel>
        </div>
    );
}
