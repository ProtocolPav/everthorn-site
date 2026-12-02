import { formatDate } from "date-fns";
import { Button } from "@/components/ui/button.tsx";
import { NOW_AND_NEXT_ROW_GRID } from "@/components/features/quests/board/now-and-next.tsx";
import { cn } from "@/lib/utils.ts";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { getRerunWindow, type ScheduleGap } from "@/lib/quest-board.ts";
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
            className={cn(NOW_AND_NEXT_ROW_GRID, "min-h-[3.25rem] bg-rose-500/5 px-4 py-2.5")}
        >
            <div className="min-w-0 @max-4xl:col-span-2">
                <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">Nothing planned from {from}</p>
                <p className="truncate text-xs text-muted-foreground">
                    {suggestion
                        ? `Last year ${suggestion.title} ran at this time${
                              suggestionStats ? ` and ${suggestionStats.total_accepts.toLocaleString()} players took it` : ""
                          }.`
                        : "Players will have no quest to take."}
                </p>
            </div>
            <div className="relative h-[18px] rounded-[6px] bg-muted/60 @max-4xl:col-span-2" role="img" aria-label={`No quest planned after ${from}`}>
                <span
                    className="absolute inset-y-0 right-0 rounded-[6px] bg-[repeating-linear-gradient(45deg,rgb(244_63_94/0.45)_0_3px,transparent_3px_7px)]"
                    style={{ left: `${gap.left * 100}%` }}
                />
            </div>
            <div className="col-span-2 flex min-w-0 justify-end gap-1.5 @max-4xl:justify-start @4xl:col-span-3">
                {suggestion && (
                    <Button size="xs" className="min-w-0" onClick={rerun} title={`Rerun ${suggestion.title}`}>
                        <span className="truncate">Rerun {suggestion.title}</span>
                    </Button>
                )}
                <Button size="xs" variant="outline" onClick={() => openEditor({ kind: "new" })}>
                    New quest
                </Button>
            </div>
        </div>
    );
}

export { ScheduleGapRow };
