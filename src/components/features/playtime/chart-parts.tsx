import { useMemo } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { formatPlaytime } from "@/lib/format.ts";
import { Separator } from "@/components/ui/separator.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
import { TrendTag } from "@/components/admin/card.tsx";
import type { PlaytimeTrend } from "@/components/features/playtime/lib/playtime.ts";

interface TrendWithTooltipProps {
    trend: PlaytimeTrend;
    /** The period compared, e.g. "7d" or "3mo". */
    period: string;
    /** What the difference is per, e.g. "day" or "month". */
    per: string;
    /** What the newer period is compared with, e.g. "last week". */
    versus: string;
}

/** The green or red trend tag, with both averages on hover. */
function TrendWithTooltip({ trend, period, per, versus }: TrendWithTooltipProps) {
    const up = trend.percent >= 0;
    const max = Math.max(trend.recentAvg, trend.priorAvg) || 1;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className="cursor-default">
                    <TrendTag value={trend.percent} />
                </span>
            </TooltipTrigger>
            <TooltipContent side="right" align="start" className="max-w-48 p-2">
                <div className="flex flex-col gap-1">
                    <CompareBar label={`Previous ${period} avg`} value={trend.priorAvg} width={trend.priorAvg / max} />
                    <CompareBar label={`Current ${period} avg`} value={trend.recentAvg} width={trend.recentAvg / max} up={up} />
                    <Separator className="my-1" />
                    <p className="text-[10px] leading-relaxed text-muted-foreground">
                        <span className={cn("inline-flex items-center gap-0.5 font-bold", up ? "text-green-500" : "text-red-500")}>
                            {up ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
                            {formatPlaytime(Math.abs(trend.diff))} / {per}
                        </span>{" "}
                        vs. {versus}
                    </p>
                </div>
            </TooltipContent>
        </Tooltip>
    );
}

function CompareBar({ label, value, width, up }: { label: string; value: number; width: number; up?: boolean }) {
    const tone = up === undefined ? undefined : up ? "green" : "red";
    return (
        <>
            <div className="flex items-center justify-between gap-3 text-[10px] text-muted-foreground">
                <span>{label}</span>
                <span className={cn("tabular-nums", tone === "green" && "text-green-500", tone === "red" && "text-red-500")}>
                    {formatPlaytime(value)}
                </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                    className={cn("h-full rounded-full", tone === "green" ? "bg-green-500" : tone === "red" ? "bg-red-500" : "bg-muted-foreground/30")}
                    style={{ width: `${Math.max(0, Math.min(1, width)) * 100}%` }}
                />
            </div>
        </>
    );
}

/** Width for a right-hand hours axis, measured from its largest label. */
function useHoursAxisWidth(values: number[]): number {
    const max = values.length ? Math.max(...values) : 0;
    return useMemo(() => {
        if (typeof document === "undefined") return 40;
        const context = document.createElement("canvas").getContext("2d");
        if (!context) return 40;
        context.font = "11px sans-serif";
        return Math.ceil(context.measureText(formatPlaytime(max, "hours")).width) + 2;
    }, [max]);
}

/** The tooltip box every playtime chart uses: a title and coloured rows. */
function ChartTooltipBox({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="rounded-md border bg-background/80 p-2 shadow-xl backdrop-blur-sm">
            <p className="text-xs font-bold text-foreground">{title}</p>
            <Separator className="my-1" />
            <div className="flex flex-col gap-1">{children}</div>
        </div>
    );
}

function ChartTooltipRow({ label, value, color }: { label: string; value: React.ReactNode; color: string }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
                <span className="h-4 w-1 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <span className="text-xs font-bold tabular-nums" style={{ color }}>
                {value}
            </span>
        </div>
    );
}

/** Shared axis styling. */
const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };

export { ChartTooltipBox, ChartTooltipRow, TrendWithTooltip, axisTick, useHoursAxisWidth };
