import { ClockIcon, SealCheckIcon, TimerIcon, UsersIcon } from "@phosphor-icons/react";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { StatChip } from "@/components/admin/stat-chip.tsx";
import { getQuestLifecycle } from "@/components/features/quests/lib/quest-lifecycle.ts";
import { getPlayingCount } from "@/components/features/quests/lib/quest-board.ts";
import { formatShortDuration } from "@/lib/format.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

interface QuestSummaryProps {
    quest: QuestOut;
    stats: QuestStatisticsOut | undefined;
    isLoading: boolean;
    /** Finish rate across all quests over the last 30 days, to compare against. */
    averageRate: number | null;
}

/** The quest's four headline numbers: accepted, playing now, finished and median time. */
function QuestSummary({ quest, stats, isLoading, averageRate }: QuestSummaryProps) {
    if (isLoading) {
        return (
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-[5.5rem] rounded-xl" />
                ))}
            </div>
        );
    }

    const lifecycle = getQuestLifecycle(quest);
    const accepts = stats?.total_accepts ?? 0;
    const none = lifecycle === "scheduled" ? "Not open yet" : "Nobody yet";
    const percent = (value: number) => `${Math.round(value * 100)}%`;

    return (
        <div data-slot="quest-summary" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <StatChip
                tone="sky"
                label="Accepted"
                icon={<UsersIcon />}
                value={accepts > 0 ? accepts.toLocaleString() : "—"}
                subtext={stats && accepts > 0 ? `${stats.total_started.toLocaleString()} started (${percent(stats.started_rate)})` : none}
            />
            <StatChip
                tone="violet"
                label={lifecycle === "expired" ? "Still on it" : "Playing now"}
                icon={<TimerIcon />}
                value={stats && accepts > 0 && lifecycle !== "expired" ? getPlayingCount(stats).toLocaleString() : accepts > 0 ? "0" : "—"}
                subtext={
                    lifecycle === "expired"
                        ? "Quest ended"
                        : stats && stats.total_pending > 0
                            ? `${stats.total_pending.toLocaleString()} accepted, not started`
                            : accepts > 0
                                ? "Everyone who accepted has started"
                                : none
                }
            />
            <StatChip
                tone="green"
                label="Finished"
                icon={<SealCheckIcon />}
                value={stats && accepts > 0 ? percent(stats.completion_rate) : "—"}
                subtext={
                    stats && accepts > 0
                        ? [
                              `${stats.total_completed.toLocaleString()} ${stats.total_completed === 1 ? "player" : "players"}`,
                              averageRate != null && `your average is ${percent(averageRate)}`,
                          ]
                              .filter(Boolean)
                              .join(" · ")
                        : none
                }
            />
            <StatChip
                tone="yellow"
                label="Median time"
                icon={<ClockIcon />}
                value={stats?.median_completion_time_seconds != null ? formatShortDuration(stats.median_completion_time_seconds) : "—"}
                subtext={stats?.median_completion_time_seconds != null ? "From start to finish" : "Nobody has finished yet"}
            />
        </div>
    );
}

export { QuestSummary };
