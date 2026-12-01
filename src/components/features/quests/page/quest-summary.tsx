import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { countQuestRewards, getPlayingCount, getQuestFlags, getQuestHealth, pluralDays, type QuestFlagFix } from "@/lib/quest-board.ts";
import { formatDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

interface QuestSummaryProps {
    quest: QuestOut;
    stats: QuestStatisticsOut | undefined;
    isLoading: boolean;
    onFix: (fix: QuestFlagFix) => void;
}

interface Figure {
    label: string;
    value: string;
    sub: string;
    tone?: "warn" | "good";
}

function percent(part: number, total: number): string {
    return total > 0 ? `${Math.round((part / total) * 100)}%` : "0%";
}

function getFigures(quest: QuestOut, stats: QuestStatisticsOut | undefined): Figure[] {
    if (!stats || stats.total_accepts === 0) {
        const rewards = countQuestRewards(quest);
        const days = Math.round((new Date(quest.end_time).getTime() - new Date(quest.start_time).getTime()) / 86_400_000);
        return [
            { label: "Accepted", value: "—", sub: getQuestLifecycle(quest) === "scheduled" ? "not open yet" : "nobody yet" },
            { label: "Objectives", value: `${quest.objectives.length}`, sub: "done in order", tone: quest.objectives.length ? undefined : "warn" },
            { label: "Rewards", value: `${rewards}`, sub: rewards ? "on finish" : "none set", tone: rewards ? undefined : "warn" },
            { label: "Runs for", value: pluralDays(days), sub: "from open to close" },
        ];
    }

    const live = getQuestLifecycle(quest) === "active";
    const dropped = stats.total_failed + stats.total_abandoned;
    return [
        { label: "Accepted", value: stats.total_accepts.toLocaleString(), sub: `${Math.round(stats.started_rate * 100)}% started` },
        live
            ? { label: "Playing now", value: getPlayingCount(stats).toLocaleString(), sub: `${stats.unique_players.toLocaleString()} players in total` }
            : { label: "Players", value: stats.unique_players.toLocaleString(), sub: `${stats.repeat_attempt_players.toLocaleString()} tried again` },
        { label: "Finished", value: `${Math.round(stats.completion_rate * 100)}%`, sub: `${stats.total_completed.toLocaleString()} players`, tone: "good" },
        { label: "Failed or dropped", value: percent(dropped, stats.total_accepts), sub: `${dropped.toLocaleString()} players` },
        {
            label: "Median time",
            value: stats.median_completion_time_seconds != null ? formatDuration(stats.median_completion_time_seconds) : "—",
            sub: stats.fastest_completion_seconds != null ? `fastest ${formatDuration(stats.fastest_completion_seconds)}` : "no finishes yet",
        },
    ];
}

/** The quest's headline numbers, beside the one problem most worth fixing. */
function QuestSummary({ quest, stats, isLoading, onFix }: QuestSummaryProps) {
    if (isLoading) return <Skeleton className="h-[92px] w-full rounded-xl" />;

    const figures = getFigures(quest, stats);
    const flag = getQuestFlags(quest, stats)[0];
    const health = stats && stats.total_accepts > 0 ? getQuestHealth(stats) : null;
    const note = flag
        ? { tone: flag.kind, title: `${flag.text}.`, reason: "", fix: flag }
        : health && (health.tone === "warn" || health.tone === "bad")
            ? { tone: health.tone, title: `${health.label}.`, reason: health.reason, fix: null }
            : null;

    return (
        <div data-slot="quest-summary" className="flex flex-wrap items-stretch gap-3.5">
            <dl className="grid min-w-0 flex-[999_1_40rem] grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] overflow-hidden rounded-xl border bg-card">
                {figures.map((figure) => (
                    <div key={figure.label} className="-mr-px border-r px-4 py-3.5">
                        <dt className="text-xs text-muted-foreground">{figure.label}</dt>
                        <dd
                            className={cn(
                                "mt-0.5 text-2xl font-bold tabular-nums tracking-tight",
                                figure.tone === "good" && "text-amber-700 dark:text-amber-400",
                                figure.tone === "warn" && "text-amber-800 dark:text-amber-300",
                            )}
                        >
                            {figure.value}
                        </dd>
                        <dd className="text-xs text-muted-foreground">{figure.sub}</dd>
                    </div>
                ))}
            </dl>

            {note && (
                <div
                    data-slot="quest-summary-note"
                    className={cn(
                        "flex flex-[1_1_20rem] flex-col justify-center gap-2 rounded-xl px-4 py-3.5 text-sm",
                        note.tone === "bad"
                            ? "bg-rose-500/10 text-rose-800 dark:text-rose-200"
                            : "bg-amber-500/10 text-amber-900 dark:text-amber-200",
                    )}
                >
                    <p className="leading-snug">
                        <strong className="font-semibold">{note.title}</strong> {note.reason}
                    </p>
                    {note.fix && (
                        <Button
                            variant="link"
                            className="h-auto w-fit p-0 font-semibold text-current underline"
                            onClick={() => onFix(note.fix.fix)}
                        >
                            {note.fix.fixLabel}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

export { QuestSummary };
