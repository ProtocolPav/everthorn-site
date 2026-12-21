import { formatDate } from "date-fns";
import { ArrowCounterClockwiseIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { NOW_AND_NEXT_ROW_GRID, TimelineTrack } from "@/components/features/quests/board/now-and-next.tsx";
import { cn } from "@/lib/utils.ts";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { getRerunWindow, type ScheduleGap } from "@/components/features/quests/lib/quest-board.ts";
import { useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet } from "@/api/nexuscore/quests/quests.ts";
import type { QuestOut } from "@/api/nexuscore/model";

interface ScheduleGapRowProps {
    gap: ScheduleGap;
    /** A past quest worth rerunning to fill the gap, if there is one. */
    suggestion: QuestOut | null;
}

/** Shown at the end of Now and next when nothing is planned for the coming weeks. */
function ScheduleGapRow({ gap, suggestion }: ScheduleGapRowProps) {
    const { openEditor } = useQuestEditor();
    const from = formatDate(gap.from, "MMM d");
    const { data: suggestionStats } = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(suggestion?.quest_id ?? 0, {
        query: { enabled: Boolean(suggestion) },
    });

    function rerun() {
        if (!suggestion) return;
        const window = getRerunWindow(suggestion, gap.from);
        openEditor(
            {
                kind: "duplicate",
                sourceId: suggestion.quest_id,
                range: { start: window.start.toISOString(), end: window.end.toISOString() },
            },
            { title: `Rerun of ${suggestion.title}` },
        );
    }

    return (
        <div
            data-slot="schedule-gap-row"
            className={cn(
                NOW_AND_NEXT_ROW_GRID,
                "min-h-14 rounded-xl bg-amber-500/[0.06] px-3 py-2.5 ring-1 ring-amber-500/20 ring-inset",
            )}
        >
            <div className="min-w-0 @max-4xl:col-span-2">
                <p className="text-sm font-bold text-amber-500">Nothing planned from {from}</p>
                <p className="truncate text-xs text-muted-foreground">
                    {suggestion
                        ? `Last year ${suggestion.title} ran at this time${
                              suggestionStats ? ` and ${suggestionStats.total_accepts.toLocaleString()} players took it` : ""
                          }.`
                        : "Players will have no quest to take."}
                </p>
            </div>
            <TimelineTrack className="@max-4xl:col-span-2" aria-label={`No quest planned after ${from}`}>
                <span
                    className="absolute inset-y-0 right-0 rounded-full bg-[repeating-linear-gradient(135deg,currentColor_0_3px,transparent_3px_6px)] text-amber-500"
                    style={{ left: `${gap.left * 100}%` }}
                />
            </TimelineTrack>
            <div className="col-span-2 flex min-w-0 justify-end gap-1.5 @max-4xl:justify-start @4xl:col-span-2">
                {suggestion && (
                    <Button size="sm" className="min-w-0 shrink" onClick={rerun} title={`Rerun ${suggestion.title}`}>
                        <ArrowCounterClockwiseIcon />
                        <span className="truncate">Rerun {suggestion.title}</span>
                    </Button>
                )}
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => openEditor({ kind: "new" })}>
                    <PlusIcon />
                    New quest
                </Button>
            </div>
        </div>
    );
}

export { ScheduleGapRow };
