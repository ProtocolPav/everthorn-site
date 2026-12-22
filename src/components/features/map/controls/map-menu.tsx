import React from "react";
import type { Icon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import type { Toggle } from "@/components/features/map/types";
import { cn } from "@/lib/utils";

/** Time to cross the gap between a button and its menu before a hovered menu closes. */
const HOVER_CLOSE_MS = 180;

interface MapMenuGroupValue {
    openId: string | null;
    /** Opened by hover, so it closes again when the mouse leaves. A click keeps it open. */
    hovered: boolean;
    open: (id: string, hovered: boolean) => void;
    close: (id: string) => void;
    keepOpen: () => void;
    closeSoon: () => void;
}

const MapMenuGroupContext = React.createContext<MapMenuGroupValue | null>(null);

function useMapMenuGroup() {
    const group = React.useContext(MapMenuGroupContext);
    if (!group) throw new Error("MapMenu must be used inside MapMenuGroup");
    return group;
}

/** Keeps one menu open at a time, so the mouse can glide from one button to the next. */
function MapMenuGroup({ children }: { children: React.ReactNode }) {
    const [state, setState] = React.useState<{ openId: string | null; hovered: boolean }>({ openId: null, hovered: false });
    const closeTimer = React.useRef<number | undefined>(undefined);

    React.useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    const value = React.useMemo<MapMenuGroupValue>(() => {
        const keepOpen = () => window.clearTimeout(closeTimer.current);
        return {
            ...state,
            open: (id, hovered) => {
                keepOpen();
                setState({ openId: id, hovered });
            },
            // Only if it's still the open one: another menu may have just replaced it
            close: (id) => setState((current) => (current.openId === id ? { openId: null, hovered: false } : current)),
            keepOpen,
            closeSoon: () => {
                keepOpen();
                closeTimer.current = window.setTimeout(
                    () => setState((current) => (current.hovered ? { openId: null, hovered: false } : current)),
                    HOVER_CLOSE_MS,
                );
            },
        };
    }, [state]);

    return <MapMenuGroupContext value={value}>{children}</MapMenuGroupContext>;
}

interface MapMenuProps {
    id: string;
    /** What the button shows. Keep it to an icon and at most a number, so the bar fits on phones. */
    trigger: React.ReactNode;
    /** The button's current state in words, for screen readers. */
    triggerLabel: string;
    /** Shown in the menu's header, next to its title. */
    icon: Icon;
    title: string;
    /** Right side of the menu's header. */
    summary?: React.ReactNode;
    footer: React.ReactNode;
    children: React.ReactNode;
}

/** A control bar button with a glass menu. Opens on hover with a mouse, on tap, and from the keyboard. */
function MapMenu({ id, trigger, triggerLabel, icon: MenuIcon, title, summary, footer, children }: MapMenuProps) {
    const group = useMapMenuGroup();
    const isOpen = group.openId === id;
    const returnFocus = React.useRef(false);

    const onMouse = (handler: () => void) => (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") handler();
    };

    return (
        <Popover open={isOpen} onOpenChange={(next) => !next && group.close(id)}>
            <PopoverTrigger
                asChild
                onPointerEnter={onMouse(() => (isOpen ? group.keepOpen() : group.open(id, true)))}
                onPointerLeave={onMouse(group.closeSoon)}
                onClick={(e) => {
                    e.preventDefault(); // We decide: clicking a hovered menu keeps it open instead of closing it
                    if (isOpen && !group.hovered) group.close(id);
                    else group.open(id, false);
                }}
            >
                <Button
                    variant="ghost"
                    aria-label={triggerLabel}
                    className="min-w-9 gap-1.5 rounded-lg bg-white/8 px-2 font-minecraft-seven touch-manipulation hover:bg-white/15 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70 data-[state=open]:bg-white/20 has-[>svg]:px-2 dark:hover:bg-white/15 dark:data-[state=open]:bg-white/20"
                >
                    {trigger}
                </Button>
            </PopoverTrigger>

            <PopoverContent
                aria-label={title}
                align="center"
                sideOffset={9}
                collisionPadding={10}
                onPointerEnter={onMouse(group.keepOpen)}
                onPointerLeave={onMouse(group.closeSoon)}
                onOpenAutoFocus={(e) => {
                    returnFocus.current = false;
                    if (group.hovered) e.preventDefault();
                }}
                onEscapeKeyDown={() => {
                    returnFocus.current = true;
                }}
                // Moving focus on any other close would shut the menu that just replaced this one
                onCloseAutoFocus={(e) => {
                    if (!returnFocus.current) e.preventDefault();
                }}
                className="flex max-h-(--radix-popover-content-available-height) w-64 flex-col rounded-2xl bg-background/70 p-2 shadow-2xl backdrop-blur-xl border-border/60"
            >
                <div className="flex h-5 items-center justify-between px-2 mb-2">
                    <div className="flex items-center gap-2">
                        <MenuIcon weight="duotone" size={15} />
                        <h3 className="text-xs font-bold tracking-tight">{title}</h3>
                    </div>
                    {summary}
                </div>
                <Separator className="mb-1.5" />
                <div role="group" aria-label={title} className="min-h-0 space-y-1 overflow-y-auto">
                    {children}
                </div>
                <Separator className="my-1.5" />
                <div className="px-2 py-1 text-center text-[10px] font-medium text-muted-foreground">{footer}</div>
            </PopoverContent>
        </Popover>
    );
}

type MapMenuStatusTone = "blue" | "green" | "amber" | "off";

const STATUS_TONES: Record<MapMenuStatusTone, { dot: string; text: string }> = {
    blue: { dot: "bg-blue-500 shadow-[0_0_4px_rgba(59,130,246,0.5)]", text: "text-blue-600/80 dark:text-blue-400/80" },
    green: { dot: "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.5)]", text: "text-green-600/80 dark:text-green-400/80" },
    amber: { dot: "bg-amber-500 shadow-[0_0_4px_rgba(245,158,11,0.5)]", text: "text-amber-600 dark:text-amber-400" },
    off: { dot: "bg-muted-foreground/40", text: "text-muted-foreground/70" },
};

interface MapMenuRowProps {
    item: Toggle;
    status: string;
    tone: MapMenuStatusTone;
    onSelect: () => void;
    /** Shown after the name. */
    detail?: React.ReactNode;
    /** Shown on the right, inside the row's own button. */
    indicator?: React.ReactNode;
    /** A second control on the right, next to (not inside) the row's button. */
    action?: React.ReactNode;
}

function MapMenuRow({ item, status, tone, onSelect, detail, indicator, action }: MapMenuRowProps) {
    const active = item.visible;

    return (
        <div
            data-slot="map-menu-row"
            className={cn(
                "flex items-center rounded-xl border bg-gradient-to-br transition-all hover:shadow-md has-[[data-slot=map-menu-row-button]:active]:scale-[0.98]",
                active
                    ? "border-primary/50 from-primary/10 to-primary/5 shadow-sm hover:from-primary/15 hover:to-primary/8"
                    : "border-border/30 from-background/40 to-background/20 hover:border-border/50 hover:from-background/60 hover:to-background/40",
            )}
        >
            <button
                type="button"
                data-slot="map-menu-row-button"
                aria-pressed={active}
                onClick={onSelect}
                className="flex min-w-0 flex-1 cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-2.5 py-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
                <span
                    className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br transition-all",
                        active ? "from-primary/20 to-primary/10 ring-1 ring-primary/40 shadow-sm" : "from-muted/60 to-muted/30",
                    )}
                >
                    {item.image && <img src={item.image} alt="" className="size-4 object-contain" />}
                    {item.icon && (
                        <item.icon weight="duotone" size={16} className={active ? "text-primary" : "text-muted-foreground"} />
                    )}
                </span>

                <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex items-center gap-1.5">
                        <span
                            className={cn(
                                "truncate text-xs font-semibold leading-tight transition-colors",
                                active ? "text-foreground" : "text-muted-foreground",
                            )}
                        >
                            {item.name}
                        </span>
                        {detail}
                    </span>
                    <span className="flex items-center gap-1">
                        <span className={cn("size-1.5 rounded-full transition-all", STATUS_TONES[tone].dot)} />
                        <span className={cn("text-[10px] font-medium leading-tight transition-colors", STATUS_TONES[tone].text)}>
                            {status}
                        </span>
                    </span>
                </span>

                {indicator}
            </button>
            {action}
        </div>
    );
}

export { MapMenu, MapMenuGroup, MapMenuRow, useMapMenuGroup };
