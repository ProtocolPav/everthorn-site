import { useId, useRef } from "react";

import { cn } from "@/lib/utils.ts";
import { Sparkline } from "@/components/common/sparkline.tsx";
import { ComingSoonTag } from "./coming-soon.tsx";
import { toneFill, toneText, type Tone } from "./tone.ts";

interface InfoTab<T extends string> {
    value: T;
    icon?: React.ReactNode;
    label: string;
    /** What the tab holds in total, never a filter result. */
    count?: React.ReactNode;
    /** One line on what is inside. Colour only a status word. */
    summary?: React.ReactNode;
    /** A line, segments, bar, stacked bar or spark from this file. */
    indicator?: React.ReactNode;
    /** The section waits on the API. */
    comingSoon?: boolean;
}

interface InfoTabsProps<T extends string> extends Omit<React.ComponentProps<"div">, "onChange"> {
    /** Accessible name for the tab list, e.g. "Quest board sections". */
    label: string;
    tabs: InfoTab<T>[];
    value: T;
    onValueChange: (value: T) => void;
    /** "fill" spreads the tabs across the width; "fit" gives each a fixed width. */
    layout?: "fill" | "fit";
    /** The selected section. It renders inside the card the tab joins. */
    children: React.ReactNode;
    /** Classes for the card under the tabs. */
    panelClassName?: string;
}

/**
 * Tabs for the 2–4 stages of work on a page (what waits on you, the main list,
 * the archive). Each tab says what is inside. The tabs sit on the page and the
 * selected one is the card's grey, joined to the card it opens. Use pill tabs
 * for filters inside a section.
 */
function InfoTabs<T extends string>({
    label,
    tabs,
    value,
    onValueChange,
    layout = "fit",
    children,
    className,
    panelClassName,
    ...props
}: InfoTabsProps<T>) {
    const id = useId();
    const listRef = useRef<HTMLDivElement>(null);
    const selectedIndex = Math.max(0, tabs.findIndex((tab) => tab.value === value));

    function focusTab(index: number) {
        const next = tabs[(index + tabs.length) % tabs.length];
        onValueChange(next.value);
        listRef.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
    }

    function onKeyDown(event: React.KeyboardEvent) {
        if (event.key === "ArrowRight") focusTab(selectedIndex + 1);
        else if (event.key === "ArrowLeft") focusTab(selectedIndex - 1);
        else if (event.key === "Home") focusTab(0);
        else if (event.key === "End") focusTab(tabs.length - 1);
        else return;
        event.preventDefault();
    }

    const first = selectedIndex === 0;
    const last = selectedIndex === tabs.length - 1 && layout === "fill";

    return (
        <div data-slot="info-tabs" className={cn("flex min-w-0 flex-col", className)} {...props}>
            <div
                ref={listRef}
                role="tablist"
                aria-label={label}
                onKeyDown={onKeyDown}
                className={cn(
                    "flex min-w-0 overflow-x-auto [scrollbar-width:none]",
                    layout === "fill" && "grid auto-cols-fr grid-flow-col",
                )}
            >
                {tabs.map((tab) => {
                    const selected = tab.value === value;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            id={`${id}-tab-${tab.value}`}
                            data-value={tab.value}
                            data-state={selected ? "active" : "inactive"}
                            aria-selected={selected}
                            aria-controls={`${id}-panel`}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => onValueChange(tab.value)}
                            className={cn(
                                "group/info-tab flex min-w-0 flex-col gap-1 rounded-t-xl px-4 pt-3 pb-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                                layout === "fit" && "w-60 shrink-0",
                                selected ? "bg-card" : "hover:bg-card/50",
                            )}
                        >
                            <span className="flex min-w-0 items-center gap-2 text-sm leading-5">
                                {tab.icon && (
                                    <span
                                        className={cn(
                                            "shrink-0 [&_svg]:size-4",
                                            selected ? "text-foreground" : "text-muted-foreground",
                                        )}
                                    >
                                        {tab.icon}
                                    </span>
                                )}
                                <span className={cn("truncate font-bold", !selected && "text-muted-foreground")}>
                                    {tab.label}
                                </span>
                                {tab.count != null && (
                                    <span className="font-light text-muted-foreground tabular-nums">{tab.count}</span>
                                )}
                            </span>
                            <span className="flex min-h-4 min-w-0 items-center gap-2 text-xs leading-4 font-light text-muted-foreground">
                                {tab.comingSoon && <ComingSoonTag />}
                                <span className="truncate">{tab.summary}</span>
                            </span>
                            <span
                                data-slot="info-tab-indicator"
                                className={cn("mt-2 flex h-4 items-end transition-opacity", !selected && "opacity-50")}
                            >
                                {tab.indicator ?? <TabLine />}
                            </span>
                        </button>
                    );
                })}
            </div>
            <div
                role="tabpanel"
                id={`${id}-panel`}
                aria-labelledby={`${id}-tab-${value}`}
                className={cn(
                    "flex min-w-0 flex-col gap-2 rounded-xl bg-card p-2 [--surface:var(--card)]",
                    first && "rounded-tl-none",
                    last && "rounded-tr-none",
                    panelClassName,
                )}
            >
                {children}
            </div>
        </div>
    );
}

/* ---- Indicators ------------------------------------------------------- */

interface TabLineProps {
    /** Which end fades: "left" for an archive, "right" for something ongoing. */
    fade?: "left" | "right" | "none";
}

/** A plain line. White on the selected tab, grey otherwise. */
function TabLine({ fade = "none" }: TabLineProps) {
    return (
        <span
            data-slot="tab-line"
            className={cn(
                "h-0.5 w-full rounded-full bg-muted-foreground group-data-[state=active]/info-tab:bg-foreground",
                fade === "left" && "mask-l-from-40%",
                fade === "right" && "mask-r-from-40%",
            )}
        />
    );
}

interface TabSegment {
    tone: Tone;
    /** Striped, for a gap that needs filling. */
    hatched?: boolean;
    /** Shown on hover, e.g. the quest's name and problem. */
    label?: string;
}

/** One short bar per item, like quest objectives. `marker` puts a tick before that index (today). */
function TabSegments({ segments, marker }: { segments: TabSegment[]; marker?: number }) {
    return (
        <span data-slot="tab-segments" className="flex w-full items-center gap-1">
            {segments.map((segment, index) => (
                <span key={index} className="contents">
                    {marker === index && <TodayTick />}
                    <span
                        title={segment.label}
                        className={cn(
                            "h-[3px] min-w-1 flex-1 rounded-full",
                            segment.hatched
                                ? cn(
                                      "bg-[repeating-linear-gradient(135deg,currentColor_0_3px,transparent_3px_6px)]",
                                      toneText[segment.tone],
                                  )
                                : toneFill[segment.tone],
                        )}
                    />
                </span>
            ))}
            {marker === segments.length && <TodayTick />}
        </span>
    );
}

function TodayTick() {
    return <span aria-hidden="true" className="h-3 w-0.5 shrink-0 rounded-full bg-foreground" />;
}

/** Progress towards something, 0 to 1. */
function TabBar({ value, tone = "sky" }: { value: number; tone?: Tone }) {
    const width = `${Math.min(1, Math.max(0, value)) * 100}%`;
    return (
        <span data-slot="tab-bar" className="h-[3px] w-full overflow-hidden rounded-full bg-muted">
            <span className={cn("block h-full rounded-full", toneFill[tone])} style={{ width }} />
        </span>
    );
}

/** How one list splits up, e.g. ongoing, available and completed. */
function TabStacked({ parts }: { parts: { value: number; tone: Tone; label?: string }[] }) {
    const total = parts.reduce((sum, part) => sum + part.value, 0) || 1;
    return (
        <span data-slot="tab-stacked" className="flex w-full items-center gap-1">
            {parts
                .filter((part) => part.value > 0)
                .map((part, index) => (
                    <span
                        key={index}
                        title={part.label}
                        className={cn("h-[3px] min-w-1 rounded-full", toneFill[part.tone])}
                        style={{ flexGrow: part.value / total, flexBasis: 0 }}
                    />
                ))}
        </span>
    );
}

/** A trend, e.g. playtime this week. */
function TabSpark({ values, tone = "sky", label }: { values: number[]; tone?: Tone; label: string }) {
    return <Sparkline values={values} label={label} stretch className={cn("h-4 w-full", toneText[tone])} />;
}

export { InfoTabs, TabBar, TabLine, TabSegments, TabSpark, TabStacked };
export type { InfoTab, InfoTabsProps, TabSegment };
