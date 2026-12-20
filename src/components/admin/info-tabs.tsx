import { cn } from "@/lib/utils.ts";
import { Progress } from "@/components/ui/progress.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { ComingSoonTag } from "./coming-soon.tsx";
import { MiniChart } from "./mini-chart.tsx";
import { toneFill, toneProgress, toneText, type Tone } from "./tone.ts";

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

interface InfoTabsProps<T extends string> extends Omit<React.ComponentProps<typeof Tabs>, "value" | "onValueChange" | "defaultValue"> {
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
 * the archive), built on shadcn Tabs. Each tab says what is inside. The tabs
 * sit on the page and the selected one is the card's grey, joined to the card
 * it opens. Use pill tabs for filters inside a section.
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
    const selectedIndex = Math.max(0, tabs.findIndex((tab) => tab.value === value));
    const first = selectedIndex === 0;
    const last = selectedIndex === tabs.length - 1 && layout === "fill";

    return (
        <Tabs
            value={value}
            onValueChange={(next) => onValueChange(next as T)}
            className={cn("min-w-0 gap-0", className)}
            {...props}
        >
            <TabsList
                aria-label={label}
                className={cn(
                    "h-auto w-full justify-start overflow-x-auto rounded-none bg-transparent p-0 [scrollbar-width:none]",
                    layout === "fill" && "grid auto-cols-fr grid-flow-col",
                )}
            >
                {tabs.map((tab) => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={cn(
                            "group/info-tab h-auto min-w-0 flex-col items-stretch justify-start gap-1 rounded-none rounded-t-xl border-0 px-4 pt-3 pb-3 text-left font-normal whitespace-normal text-muted-foreground shadow-none",
                            "hover:bg-card/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none",
                            "data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-card dark:data-[state=active]:text-foreground",
                            layout === "fit" ? "w-60 flex-none shrink-0" : "flex-1",
                        )}
                    >
                        <span className="flex min-w-0 items-center gap-2 text-sm leading-5">
                            {tab.icon && <span className="shrink-0 [&_svg]:size-4">{tab.icon}</span>}
                            <span className="truncate font-bold">{tab.label}</span>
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
                            className="mt-2 flex h-4 items-end opacity-50 transition-opacity group-data-[state=active]/info-tab:opacity-100"
                        >
                            {tab.indicator ?? <TabLine />}
                        </span>
                    </TabsTrigger>
                ))}
            </TabsList>
            <TabsContent
                value={value}
                className={cn(
                    "flex min-w-0 flex-col gap-2 rounded-xl bg-card p-2 [--surface:var(--card)]",
                    first && "rounded-tl-none",
                    last && "rounded-tr-none",
                    panelClassName,
                )}
            >
                {children}
            </TabsContent>
        </Tabs>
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

/** Progress towards something, 0 to 1, on a shadcn Progress. */
function TabBar({ value, tone = "sky", label }: { value: number; tone?: Tone; label?: string }) {
    return (
        <Progress
            value={Math.min(1, Math.max(0, value)) * 100}
            aria-label={label}
            className={cn("h-[3px] bg-muted", toneProgress[tone])}
        />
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

/** A trend, e.g. playtime this week, as a small recharts line. */
function TabSpark({ values, tone = "sky", label }: { values: number[]; tone?: Tone; label: string }) {
    return <MiniChart values={values} label={label} variant="line" className={cn("h-4", toneText[tone])} />;
}

export { InfoTabs, TabBar, TabLine, TabSegments, TabSpark, TabStacked };
export type { InfoTab, InfoTabsProps, TabSegment };
