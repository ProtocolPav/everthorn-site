import { SplitBar } from "@/components/admin/split-bar.tsx";
import { getPlayingCount } from "@/components/features/quests/lib/quest-board.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestStatisticsOut } from "@/api/nexuscore/model";

/**
 * Everyone who accepted a quest, split by where they are: finished green,
 * playing sky, not started grey, failed or dropped red. Above it, how many
 * accepted and the share who finished. Used by Now and next and Past.
 */
function QuestPlayersCell({ stats, className }: { stats?: QuestStatisticsOut; className?: string }) {
    if (!stats || stats.total_accepts === 0) {
        return <span className={cn("text-sm text-muted-foreground", className)}>—</span>;
    }
    return (
        <div data-slot="quest-players-cell" className={cn("flex min-w-0 flex-col gap-1.5", className)}>
            <span className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                <span>
                    {stats.total_accepts.toLocaleString()} <span className="text-muted-foreground">accepted</span>
                </span>
                <span className="text-muted-foreground">
                    <span className="text-foreground">{Math.round(stats.completion_rate * 100)}%</span> done
                </span>
            </span>
            <SplitBar
                label={`${stats.total_accepts.toLocaleString()} accepted`}
                parts={[
                    { value: stats.total_completed, tone: "green", label: "Finished" },
                    { value: getPlayingCount(stats), tone: "sky", label: "Playing" },
                    { value: stats.total_pending, tone: "grey", label: "Not started" },
                    { value: stats.total_failed + stats.total_abandoned, tone: "red", label: "Failed or dropped" },
                ]}
            />
        </div>
    );
}

export { QuestPlayersCell };
