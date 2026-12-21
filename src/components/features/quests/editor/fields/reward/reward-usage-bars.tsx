import type { RewardUsageWeek } from "@/api/nexuscore/model";
import { REWARD_HEAT_STYLES } from "@/components/features/quests/editor/fields/reward/reward-heat.ts";
import { RECENT_WEEKS, type RewardHeat } from "@/components/features/quests/lib/reward-statistics.ts";
import { cn } from "@/lib/utils.ts";

interface RewardUsageBarsProps extends React.ComponentProps<"div"> {
    weekly: RewardUsageWeek[];
    heat: RewardHeat;
    /** Accessible description of what the bars count */
    label: string;
}

/** Weekly amounts as bars, oldest first. The recent weeks are coloured by heat, older ones are muted. */
function RewardUsageBars({ weekly, heat, label, className, ...props }: RewardUsageBarsProps) {
    const max = Math.max(1, ...weekly.map((week) => week.amount));

    return (
        <div
            data-slot="reward-usage-bars"
            role="img"
            aria-label={label}
            className={cn("flex items-end gap-px", className)}
            {...props}
        >
            {weekly.map((week, index) => {
                const recent = index >= weekly.length - RECENT_WEEKS;
                return (
                    <span
                        key={week.week_start}
                        className={cn(
                            "flex-1 rounded-t-[2px]",
                            recent ? REWARD_HEAT_STYLES[heat].bar : "bg-muted-foreground/25",
                        )}
                        style={{ height: week.amount > 0 ? `${Math.max(8, (week.amount / max) * 100)}%` : "2px" }}
                    />
                );
            })}
        </div>
    );
}

export { RewardUsageBars };
