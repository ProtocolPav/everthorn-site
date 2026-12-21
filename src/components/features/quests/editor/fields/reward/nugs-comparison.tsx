import type { BalanceDistribution } from "@/api/nexuscore/model";
import { REWARD_STATISTICS_PARAMS, scalePercent } from "@/components/features/quests/lib/reward-statistics.ts";
import { cn } from "@/lib/utils.ts";

interface NugsComparisonProps {
    amount: number | null;
    distribution: BalanceDistribution | undefined;
    className?: string;
}

function formatNugs(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Where a Nugs amount sits against what objectives have paid recently. */
function NugsComparison({ amount, distribution, className }: NugsComparisonProps) {
    const days = REWARD_STATISTICS_PARAMS.distribution_days;

    if (!distribution || distribution.objectives === 0) {
        return (
            <div data-slot="nugs-comparison" className={cn("rounded-lg border border-dashed p-3 text-xs text-muted-foreground", className)}>
                No objective has paid Nugs in the last {days} days, so there is nothing to compare with yet.
            </div>
        );
    }

    const scaleMax = Math.max(10, distribution.objective_max ?? 0);
    const marks = [
        distribution.objective_median != null && { value: distribution.objective_median, label: `median ${formatNugs(distribution.objective_median)}` },
        distribution.objective_p90 != null && { value: distribution.objective_p90, label: `top 10% · ${formatNugs(distribution.objective_p90)}` },
    ].filter((mark): mark is { value: number; label: string } => Boolean(mark));

    return (
        <div data-slot="nugs-comparison" className={cn("flex flex-col gap-2", className)}>
            <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold">How {amount ?? "it"} compares</span>
                <span className="text-xs text-muted-foreground">Nugs per objective, last {days} days</span>
            </div>

            <div className="relative h-14">
                <div className="absolute inset-x-0 top-[22px] h-3 rounded-full bg-gradient-to-r from-muted to-gold/50" />
                {marks.map((mark) => (
                    <div key={mark.label}>
                        <div
                            className="absolute top-[18px] h-5 w-0.5 bg-muted-foreground"
                            style={{ left: `${scalePercent(mark.value, scaleMax)}%` }}
                        />
                        <div
                            className="absolute top-[42px] -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground"
                            style={{ left: `${scalePercent(mark.value, scaleMax)}%` }}
                        >
                            {mark.label}
                        </div>
                    </div>
                ))}
                {amount != null && amount >= 1 && (
                    <div
                        className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                        style={{ left: `${scalePercent(amount, scaleMax)}%` }}
                        aria-hidden="true"
                    >
                        <span className="rounded bg-gold px-1.5 text-[11px] font-extrabold text-black">{amount}</span>
                        <span className="h-[22px] w-0.5 bg-gold" />
                    </div>
                )}
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>1</span>
                <span>{scaleMax}+</span>
            </div>
        </div>
    );
}

export { NugsComparison };
