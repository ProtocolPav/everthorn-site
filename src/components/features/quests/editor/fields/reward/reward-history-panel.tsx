import type { RewardUsageOut } from "@/api/nexuscore/model";
import { RewardUsageBars } from "@/components/features/quests/editor/fields/reward/reward-usage-bars.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { REWARD_HEAT_STYLES } from "@/components/features/quests/editor/fields/reward/reward-heat.ts";
import { daysSinceLastGiven, getRewardHeat, usageRatio } from "@/components/features/quests/lib/reward-statistics.ts";
import { cn } from "@/lib/utils.ts";

interface RewardHistoryPanelProps {
    kind: "item" | "balance";
    usage: RewardUsageOut | undefined;
    /** Formatted item name, e.g. "Diamond". Ignored for balance. */
    itemName?: string | null;
    isLoading?: boolean;
    isError?: boolean;
    className?: string;
}

function formatDaysAgo(days: number): string {
    if (days === 0) return "today";
    if (days === 1) return "yesterday";
    return `${days} days ago`;
}

function headline(kind: RewardHistoryPanelProps["kind"]): string {
    return kind === "balance" ? "Paid out by quests" : "Given out lately";
}

function summary(kind: RewardHistoryPanelProps["kind"], usage: RewardUsageOut, name: string): string {
    const heat = getRewardHeat(usage);
    const players = usage.recent_players === 1 ? "1 player" : `${usage.recent_players} players`;
    const days = daysSinceLastGiven(usage);
    const subject = kind === "balance" ? "Nugs" : name;

    if (heat === "hot") {
        return kind === "balance"
            ? `${players} received Nugs in the last 30 days, well above the usual pace.`
            : `${players} got ${subject} in the last 30 days. Consider a different reward for this objective.`;
    }
    if (heat === "quiet") {
        const last = days != null ? `Last given ${formatDaysAgo(days)}. ` : "";
        return kind === "balance" ? `${last}Fewer Nugs than usual lately.` : `${last}A fresh pick for players.`;
    }
    return usage.recent_players > 0
        ? `${players} received ${subject} in the last 30 days.`
        : `Not given in the last 30 days.`;
}

/** How much of a reward players have received from quests: recent, all time and per week. */
function RewardHistoryPanel({ kind, usage, itemName, isLoading, isError, className }: RewardHistoryPanelProps) {
    const name = itemName || "this item";

    if (isLoading) {
        return (
            <div data-slot="reward-history" className={cn("flex flex-col gap-2 rounded-lg border p-3", className)}>
                <span className="text-xs text-muted-foreground">Loading reward history</span>
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-10 w-full" />
            </div>
        );
    }

    if (isError) {
        return (
            <div data-slot="reward-history" className={cn("rounded-lg border border-dashed p-3 text-xs text-muted-foreground", className)}>
                Reward history couldn't be loaded. You can still add the reward.
            </div>
        );
    }

    if (kind === "item" && !itemName) {
        return (
            <div data-slot="reward-history" className={cn("rounded-lg border border-dashed p-3 text-xs leading-relaxed text-muted-foreground", className)}>
                Pick an item to see how often quests have given it out.
            </div>
        );
    }

    const heat = getRewardHeat(usage);
    const style = REWARD_HEAT_STYLES[heat];

    if (!usage || heat === "never") {
        return (
            <div data-slot="reward-history" className={cn("rounded-lg border p-3 text-xs leading-relaxed", style.panel, className)}>
                <div className="mb-0.5 text-[13px] font-semibold">{style.label}</div>
                {kind === "balance" ? "No quest has paid out Nugs yet." : `No quest has given ${name} yet.`}
            </div>
        );
    }

    const ratio = usageRatio(usage);
    const ratioLabel = heat === "hot" && ratio != null
        ? `${ratio.toFixed(1)}× usual`
        : style.label;

    return (
        <div data-slot="reward-history" className={cn("flex flex-col gap-2.5 rounded-lg border p-3", style.panel, className)}>
            <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">{headline(kind)}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", style.badge)}>{ratioLabel}</span>
            </div>

            <div className="flex gap-5">
                <div>
                    <div className={cn("text-xl font-extrabold tabular-nums", style.text)}>
                        {usage.recent_amount.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-muted-foreground">last 30 days</div>
                </div>
                <div>
                    <div className="text-xl font-extrabold tabular-nums">{usage.total_amount.toLocaleString()}</div>
                    <div className="text-[11px] text-muted-foreground">all time · {usage.total_grants.toLocaleString()} times</div>
                </div>
            </div>

            {usage.weekly.length > 0 && (
                <div className="flex flex-col gap-1">
                    <RewardUsageBars
                        weekly={usage.weekly}
                        heat={heat}
                        className="h-10 gap-[3px]"
                        label={`${kind === "balance" ? "Nugs" : name} given per week, last ${usage.weekly.length} weeks`}
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>{usage.weekly.length} weeks ago</span>
                        <span>this week</span>
                    </div>
                </div>
            )}

            <p className="text-xs leading-relaxed text-foreground/80">{summary(kind, usage, name)}</p>
        </div>
    );
}

export { RewardHistoryPanel };
