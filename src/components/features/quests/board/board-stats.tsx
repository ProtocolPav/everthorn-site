import { Sparkline } from "@/components/common/sparkline.tsx";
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
}

function StatTile({ label, value, delta, positive, trend, trendClassName }: StatTileProps) {
    return (
        <div data-slot="board-stat" className="flex items-center gap-4 rounded-xl border bg-card px-3.5 py-2.5">
            <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="flex items-baseline gap-1.5 text-xl font-bold tabular-nums tracking-tight">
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
            <Sparkline values={trend} label={`${label}, last 30 days`} className={trendClassName} />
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
            <div className="flex flex-wrap gap-3">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-[58px] w-48 rounded-xl" />
                ))}
            </div>
        );
    }

    if (!summary) return null;

    const { current, previous, trend } = summary;
    const rateDelta = Math.round((current.finishRate - previous.finishRate) * 100);

    return (
        <dl data-slot="board-stats" className="flex flex-wrap gap-3">
            <StatTile
                label="Accepted, 30 days"
                value={current.accepts.toLocaleString()}
                delta={percentChange(current.accepts, previous.accepts)}
                positive={current.accepts >= previous.accepts}
                trend={trend.accepts}
                trendClassName="text-sky-600 dark:text-sky-400"
            />
            <StatTile
                label="Finished"
                value={current.completions.toLocaleString()}
                delta={percentChange(current.completions, previous.completions)}
                positive={current.completions >= previous.completions}
                trend={trend.completions}
                trendClassName="text-amber-600 dark:text-amber-400"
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
