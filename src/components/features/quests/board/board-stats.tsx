import { MiniChart } from "@/components/admin/mini-chart.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import type { BoardSummary } from "@/hooks/use-quest-board-stats.ts";

interface BoardStatsProps {
    summary: BoardSummary | null;
    isLoading: boolean;
}

interface StatTileProps {
    label: string;
    value: string;
    delta: string | null;
    /** Whether the change is good news. Null hides the colour. */
    positive: boolean | null;
    trend: number[];
    trendClassName: string;
    /** Added after the label where there's room, e.g. "30 days". */
    period?: string;
}

function StatTile({ label, period, value, delta, positive, trend, trendClassName }: StatTileProps) {
    return (
        <div data-slot="board-stat" className="flex min-w-0 items-center gap-4 rounded-xl border bg-card px-3 py-2.5 sm:px-3.5">
            <div className="flex min-w-0 flex-col">
                <dt className="truncate text-xs text-muted-foreground">
                    {label}
                    {period && <span className="max-sm:hidden">, {period}</span>}
                </dt>
                <dd className="flex flex-wrap items-baseline gap-x-1.5 text-lg font-bold tabular-nums tracking-tight sm:text-xl">
                    {value}
                    {delta && (
                        <span
                            className={cn(
                                "text-xs font-semibold",
                                positive === null && "text-muted-foreground",
                                positive === true && "text-emerald-700 dark:text-emerald-400",
                                positive === false && "text-rose-700 dark:text-rose-400",
                            )}
                        >
                            {delta}
                        </span>
                    )}
                </dd>
            </div>
            {/* The tiles share the width in a grid below lg, which leaves no room for the trend. */}
            <MiniChart values={trend} label={`${label}, last 30 days`} variant="line" className={cn("h-7 w-18 shrink-0", trendClassName, "max-lg:hidden")} />
        </div>
    );
}

function percentChange(current: number, previous: number): string | null {
    if (previous === 0) return null;
    const change = Math.round(((current - previous) / previous) * 100);
    return `${change >= 0 ? "+" : "−"}${Math.abs(change)}%`;
}

/** The last 30 days across every quest, each compared with the 30 days before. */
function BoardStats({ summary, isLoading }: BoardStatsProps) {
    if (isLoading && !summary) {
        return (
            <div className="grid w-full grid-cols-3 gap-2 sm:gap-3 lg:flex lg:w-auto lg:flex-wrap">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-[58px] rounded-xl lg:w-48" />
                ))}
            </div>
        );
    }

    if (!summary) return null;

    const { current, previous, trend } = summary;
    const rateDelta = Math.round((current.finishRate - previous.finishRate) * 100);

    return (
        <dl data-slot="board-stats" className="grid w-full grid-cols-3 gap-2 sm:gap-3 lg:flex lg:w-auto lg:flex-wrap">
            <StatTile
                label="Accepted"
                period="30 days"
                value={current.accepts.toLocaleString()}
                delta={percentChange(current.accepts, previous.accepts)}
                positive={current.accepts >= previous.accepts}
                trend={trend.accepts}
                trendClassName="text-lapis"
            />
            <StatTile
                label="Finished"
                value={current.completions.toLocaleString()}
                delta={percentChange(current.completions, previous.completions)}
                positive={current.completions >= previous.completions}
                trend={trend.completions}
                trendClassName="text-gold"
            />
            <StatTile
                label="Finish rate"
                value={`${Math.round(current.finishRate * 100)}%`}
                delta={previous.accepts > 0 ? `${rateDelta >= 0 ? "+" : "−"}${Math.abs(rateDelta)} pts` : null}
                positive={previous.accepts > 0 ? rateDelta >= 0 : null}
                trend={trend.finishRate}
                trendClassName="text-muted-foreground"
            />
        </dl>
    );
}

export { BoardStats };
