import { Link } from "@tanstack/react-router";
import { formatDistanceStrict } from "date-fns";
import { CaretRightIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { AdminCard } from "@/components/admin/card.tsx";
import { ComingSoonTag } from "@/components/admin/coming-soon.tsx";
import { DateTile } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { DailyActionsMenu } from "@/components/features/quests/daily/daily-actions-menu.tsx";
import { DailyRewards, DailyRules, TemplateName, formatUtc } from "@/components/features/quests/daily/daily-parts.tsx";
import { useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet } from "@/api/nexuscore/quests/quests.ts";
import { dailyElapsed } from "@/components/features/quests/daily/lib/daily-board.ts";
import { getPlayingCount } from "@/components/features/quests/lib/quest-board.ts";
import { objectiveShortLabel, sortedObjectives } from "@/components/features/quests/lib/quest-progress-edit.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { DailyQuestOut } from "@/api/nexuscore/model";

/** Under this many hours left, a live daily reads "Closing soon" in amber. */
const CLOSING_SOON_HOURS = 6;

function Stat({ label, value, note, tone }: { label: string; value: React.ReactNode; note: React.ReactNode; tone?: string }) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{label}</span>
            <span className={cn("text-2xl leading-tight tabular-nums", tone)}>{value}</span>
            <span className="truncate text-xs text-muted-foreground">{note}</span>
        </div>
    );
}

interface DailyLiveCardProps {
    daily: DailyQuestOut;
    /** The template's name; undefined while templates load. */
    templateName: string | null | undefined;
    /** Today's daily can still be rerolled; yesterday's, still open, can't. */
    canReroll: boolean;
}

/**
 * A daily that is open right now, in full: how long it has left, how many took
 * it and finished, how far players get, and what it gives.
 */
function DailyLiveCard({ daily, templateName, canReroll }: DailyLiveCardProps) {
    const { quest } = daily;
    const { data: stats, isLoading } = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(quest.quest_id, {
        query: { refetchInterval: 60_000 },
    });
    const now = new Date();
    const end = new Date(quest.end_time);
    const hoursLeft = (end.getTime() - now.getTime()) / 3_600_000;
    const closing = hoursLeft < CLOSING_SOON_HOURS;
    const elapsed = dailyElapsed(daily, now);
    const objectives = sortedObjectives(quest);
    const took = stats?.total_accepts ?? 0;
    const rate = stats && took > 0 ? Math.round(stats.completion_rate * 100) : null;

    return (
        <AdminCard data-slot="daily-live-card" className="@container gap-4 bg-row p-4">
            <div className="flex items-start gap-3">
                <DateTile date={daily.quest_date + "T00:00:00Z"} top="weekday" utc />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link
                            to="/admin/quests/$id"
                            params={{ id: `${quest.quest_id}` }}
                            className="min-w-0 truncate text-base font-bold underline-offset-4 hover:underline"
                        >
                            {quest.title}
                        </Link>
                        <Tag tone={closing ? "amber" : "green"} dot>
                            {closing ? "Closing soon" : "Live"}
                        </Tag>
                        {quest.last_edited_at && <Tag tone="sky">Edited</Tag>}
                    </div>
                    <TemplateName name={templateName} />
                </div>
                <DailyActionsMenu daily={daily} canReroll={canReroll} />
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-muted-foreground">
                        Opened {formatUtc(quest.start_time, { weekday: "short", hour: "2-digit", minute: "2-digit" })} UTC
                    </span>
                    <span className={cn("font-bold tabular-nums", closing ? "text-amber-500" : "text-green-500")}>
                        Closes in {formatDistanceStrict(end, now)}
                    </span>
                </div>
                <div className="relative h-1.5 overflow-hidden rounded-full bg-track" role="img" aria-label={`${Math.round(elapsed * 100)}% of its 30 hours gone`}>
                    <span
                        className={cn("absolute inset-y-0 left-0 rounded-full", closing ? "bg-amber-500" : "bg-green-500")}
                        style={{ width: `${elapsed * 100}%` }}
                    />
                </div>
            </div>

            {isLoading ? (
                <Skeleton className="h-20 rounded-xl" />
            ) : (
                <div className="grid grid-cols-2 gap-4 rounded-xl bg-background/60 p-3 @lg:grid-cols-4">
                    <Stat label="Took" value={took} note={stats ? `${stats.total_started} started` : "—"} />
                    <Stat
                        label="Finished"
                        value={stats?.total_completed ?? 0}
                        note={stats ? `${getPlayingCount(stats)} still playing` : "—"}
                        tone="text-green-500"
                    />
                    <Stat label="Finish rate" value={rate === null ? "—" : `${rate}%`} note="of those who took it" />
                    <Stat
                        label="Median"
                        value={stats?.median_completion_time_seconds ? formatShortDuration(stats.median_completion_time_seconds) : "—"}
                        note="to finish"
                    />
                </div>
            )}

            {objectives.length > 0 && (
                <section className="flex flex-col gap-2">
                    <h3 className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Objectives · players past each</h3>
                    {objectives.map((objective, index) => {
                        const objectiveStats = stats?.objectives.find((entry) => entry.objective_id === objective.objective_id);
                        const past = objectiveStats?.players_completed ?? 0;
                        const last = index === objectives.length - 1;
                        return (
                            <div key={objective.objective_id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm">
                                <span className="truncate">{objectiveShortLabel(objective)}</span>
                                <span className="h-1.5 overflow-hidden rounded-full bg-track">
                                    <span
                                        className={cn("block h-full rounded-full", last ? "bg-green-500" : "bg-sky-500")}
                                        style={{ width: `${took > 0 ? (past / took) * 100 : 0}%` }}
                                    />
                                </span>
                                <span className="text-right text-xs tabular-nums text-muted-foreground">
                                    {past} / {took}
                                </span>
                            </div>
                        );
                    })}
                </section>
            )}

            <div className="flex items-center justify-between gap-3 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Finishes per hour
                <ComingSoonTag />
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-background/60 pt-3">
                <DailyRewards quest={quest} />
                <DailyRules quest={quest} />
                <Button variant="ghost" size="sm" className="ml-auto" asChild>
                    <Link to="/admin/quests/$id" params={{ id: `${quest.quest_id}` }}>
                        Open quest
                        <CaretRightIcon />
                    </Link>
                </Button>
            </div>
        </AdminCard>
    );
}

export { DailyLiveCard };
