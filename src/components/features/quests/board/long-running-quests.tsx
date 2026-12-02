import { useState } from "react";
import { formatDate } from "date-fns";
import { Link } from "@tanstack/react-router";
import { ChartBarIcon, CopyIcon, DotsThreeIcon, PencilSimpleIcon, StopCircleIcon, UsersIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { QuestTypeBadge } from "@/components/features/quests/quest-type-badge.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import { getPlayingCount, LONG_RUNNING_DAYS } from "@/lib/quest-board.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

interface LongRunningQuestsProps {
    /** Live and scheduled quests that run longer than LONG_RUNNING_DAYS. */
    quests: QuestOut[];
    statsById: Map<number, QuestStatisticsOut>;
}

/** Four columns when the card is wide; when it's narrow, the quest and its actions with the numbers under the title. */
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 @3xl:grid-cols-[minmax(0,1fr)_4rem_7.5rem_4.5rem] @3xl:gap-4";

/** "Since Jun 14, 2026, until 2029": the end is usually years away, so only its year is useful. */
function runText(quest: QuestOut): string {
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const opens = getQuestLifecycle(quest) === "scheduled" ? `Opens ${formatDate(start, "MMM d, yyyy")}` : `Since ${formatDate(start, "MMM d, yyyy")}`;
    return `${opens}, until ${end.getFullYear() === start.getFullYear() ? formatDate(end, "MMM d") : end.getFullYear()}`;
}

function LongRunningRow({ quest, stats }: { quest: QuestOut; stats?: QuestStatisticsOut }) {
    const { openEditor } = useQuestEditor();
    const { expireNow } = useQuestActions(quest);
    const [confirmEnd, setConfirmEnd] = useState(false);

    const id = `${quest.quest_id}`;
    const live = getQuestLifecycle(quest) === "active";
    const playing = live && stats ? getPlayingCount(stats) : null;
    const rate = stats && stats.total_accepts > 0 ? Math.round(stats.completion_rate * 100) : null;

    return (
        <div data-slot="long-running-row" className={cn(ROW_GRID, "min-h-[3.25rem] border-b px-4 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30")}>
            <div className="flex min-w-0 flex-col gap-0.5">
                <Link to="/admin/quests/$id" params={{ id }} className="w-fit max-w-full truncate text-sm font-semibold underline-offset-4 hover:underline">
                    {quest.title}
                </Link>
                <span className="flex min-w-0 items-center gap-2 text-xs">
                    <QuestTypeBadge short type={quest.quest_type} className="shadow-none" />
                    <span className="truncate tabular-nums text-muted-foreground">{runText(quest)}</span>
                </span>
                {/* The Playing and Finished columns don't fit in a narrow card. */}
                <span className="text-xs tabular-nums text-muted-foreground @3xl:hidden">
                    {playing !== null ? `${playing.toLocaleString()} playing, ` : ""}
                    {rate === null ? "no finishers yet" : `${rate}% finished`}
                </span>
            </div>

            <span className="text-right text-sm font-semibold tabular-nums @max-3xl:hidden">{playing === null ? "—" : playing.toLocaleString()}</span>

            <div className="flex items-center gap-2 @max-3xl:hidden">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full bg-gold" style={{ width: `${rate ?? 0}%` }} />
                </span>
                <span className={cn("w-9 text-right text-sm tabular-nums", rate === null && "text-muted-foreground")}>
                    {rate === null ? "—" : `${rate}%`}
                </span>
            </div>

            <div className="flex justify-end gap-0.5 @max-3xl:self-start">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-lapis-ink hover:bg-lapis-soft hover:text-lapis-ink"
                    aria-label={`Edit ${quest.title}`}
                    title="Edit"
                    onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}
                >
                    <PencilSimpleIcon />
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${quest.title}`}>
                            <DotsThreeIcon weight="bold" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                            <Link to="/admin/quests/$id" params={{ id }} search={{ tab: "players" }}>
                                <UsersIcon /> Players
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link to="/admin/quests/$id" params={{ id }} search={{ tab: "results" }}>
                                <ChartBarIcon /> See results
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => openEditor({ kind: "duplicate", sourceId: quest.quest_id }, { title: `Copy of ${quest.title}` })}
                        >
                            <CopyIcon /> Copy as new quest
                        </DropdownMenuItem>
                        {live && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => setConfirmEnd(true)}>
                                    <StopCircleIcon /> End now…
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <ConfirmDialog
                open={confirmEnd}
                onOpenChange={setConfirmEnd}
                title={`End ${quest.title} now?`}
                description="Players still on it keep their progress but can no longer finish. You can reopen it later."
                confirmLabel="End quest"
                destructive
                onConfirm={expireNow}
            />
        </div>
    );
}

/**
 * Quests that are always available, like the forever quests. They run for months or
 * years, so they're listed here instead of on the Now and next timeline, where they'd
 * fill every row and hide schedule gaps.
 */
function LongRunningQuests({ quests, statsById }: LongRunningQuestsProps) {
    const rows = [...quests].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

    return (
        <section aria-labelledby="long-running-heading" data-slot="long-running-quests" className="@container overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b px-4 py-2.5">
                <h2 id="long-running-heading" className="text-sm font-semibold tracking-normal">
                    Long-running <span className="font-normal tabular-nums text-muted-foreground">{rows.length}</span>
                </h2>
                <p className="text-xs text-muted-foreground">
                    Quests that run longer than {LONG_RUNNING_DAYS} days. They stay off the timeline and out of Needs attention.
                </p>
            </div>

            <div className={cn(ROW_GRID, "border-b px-4 py-2 text-xs text-muted-foreground @max-3xl:hidden")}>
                <span>Quest</span>
                <span className="text-right">Playing</span>
                <span>Finished</span>
                <span className="text-right">Actions</span>
            </div>

            {rows.map((quest) => (
                <LongRunningRow key={quest.quest_id} quest={quest} stats={statsById.get(quest.quest_id)} />
            ))}
        </section>
    );
}

export { LongRunningQuests };
