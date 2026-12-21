import { useMemo, useState } from "react";
import { formatDate } from "date-fns";
import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarIcon, ClockIcon, CopyIcon, DotsThreeIcon, PencilSimpleIcon, PlayIcon, StopCircleIcon, UsersIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { ProblemNote } from "@/components/admin/problem-note.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { SplitBar } from "@/components/admin/split-bar.tsx";
import { QuestTypeTag } from "@/components/features/quests/quest-type-tag.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import {
    daysFromNow,
    ENDING_SOON_DAYS,
    getQuestFlags,
    getPlayingCount,
    getTimelineBar,
    getTimelineWeeks,
    pluralDays,
    type QuestFlag,
} from "@/lib/quest-board.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

interface NowAndNextProps {
    /** Live and scheduled quests. */
    quests: QuestOut[];
    statsById: Map<number, QuestStatisticsOut>;
    /** Extra rows after the quests, e.g. the schedule gap. */
    footer?: React.ReactNode;
}

/**
 * Five columns when the card is wide. When it's narrow (a phone, or a tablet with the
 * sidebar open) a row stacks instead: the quest and its actions, then the timeline across
 * the full width. Cells place themselves with @max-4xl:, the card's own width.
 */
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 @4xl:grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_10rem_4.5rem] @4xl:gap-4";

function sortNowAndNext(quests: QuestOut[]): QuestOut[] {
    return [...quests].sort((a, b) => {
        const aLive = getQuestLifecycle(a) === "active" ? 0 : 1;
        const bLive = getQuestLifecycle(b) === "active" ? 0 : 1;
        if (aLive !== bLive) return aLive - bLive;
        // Live: ending soonest first. Scheduled: opening soonest first.
        const key = aLive === 0 ? "end_time" : "start_time";
        return new Date(a[key]).getTime() - new Date(b[key]).getTime();
    });
}

/**
 * The board timeline's track: the empty bar, a faint mark each week, and a
 * brighter one for today. The marks sit on top of the bars and overhang the
 * track, so the weeks read across a quest's bar too.
 */
function TimelineTrack({ className, children, ...props }: React.ComponentProps<"div">) {
    const weeks = getTimelineWeeks();
    return (
        <div data-slot="timeline-track" role="img" className={cn("relative h-1.5 rounded-full bg-track", className)} {...props}>
            {children}
            {weeks.slice(1, -1).map((week, index) => (
                <span
                    key={week.position}
                    aria-hidden="true"
                    className={cn(
                        "absolute -inset-y-1 w-px -translate-x-1/2 rounded-full",
                        index === 0 ? "-inset-y-1.5 w-0.5 bg-foreground/60" : "bg-foreground/20",
                    )}
                    style={{ left: `${week.position * 100}%` }}
                />
            ))}
        </div>
    );
}

/**
 * Everyone who accepted a quest, split by where they are: finished green,
 * playing sky, not started grey, failed or dropped red. Above it, how many
 * accepted and the share who finished.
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

function NowAndNextRow({ quest, stats }: { quest: QuestOut; stats?: QuestStatisticsOut }) {
    const { openEditor } = useQuestEditor();
    const navigate = useNavigate();
    const { extend, expireNow, startNow } = useQuestActions(quest);
    const [confirm, setConfirm] = useState<"end" | "start" | null>(null);

    const id = `${quest.quest_id}`;
    const live = getQuestLifecycle(quest) === "active";
    const flags = getQuestFlags(quest, stats);
    const bar = getTimelineBar(quest);
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);

    const daysLeft = Math.max(daysFromNow(end), 1);
    const status = live ? `${pluralDays(daysLeft)} left` : `Opens in ${pluralDays(Math.max(daysFromNow(start), 1))}`;
    const statusTone = live ? (daysLeft <= ENDING_SOON_DAYS ? "text-red-500" : "text-foreground") : "text-muted-foreground";
    const finishRate = stats && stats.total_accepts > 0 ? Math.round(stats.completion_rate * 100) : null;

    function rerun() {
        openEditor({ kind: "duplicate", sourceId: quest.quest_id }, { title: `Copy of ${quest.title}` });
    }

    function fix(flag: QuestFlag) {
        if (flag.fix === "extend") extend();
        else if (flag.fix === "results") navigate({ to: "/admin/quests/$id", params: { id }, search: { tab: "results" } });
        else openEditor({ kind: "edit", questId: quest.quest_id });
    }

    return (
        <div data-slot="now-and-next-row">
            <div className={cn(ROW_GRID, rowClasses(live), "min-h-14 py-2.5")}>
                <div className="flex min-w-0 flex-col gap-0.5 @max-4xl:col-start-1 @max-4xl:row-start-1">
                    <Link
                        to="/admin/quests/$id"
                        params={{ id }}
                        className="w-fit max-w-full truncate text-sm font-bold underline-offset-4 hover:underline"
                    >
                        {quest.title}
                    </Link>
                    <span className="flex min-w-0 items-center gap-2 text-xs">
                        <QuestTypeTag type={quest.quest_type} />
                        <span className={cn("shrink-0", statusTone)}>{status}</span>
                        <span className="truncate tabular-nums text-muted-foreground">
                            {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")}
                        </span>
                    </span>
                    {flags.map((flag) => (
                        <ProblemNote
                            key={flag.text}
                            tone={flag.kind === "bad" ? "red" : "amber"}
                            problem={flag.text}
                            fix={flag.fixLabel}
                            onFix={() => fix(flag)}
                            className="mt-1"
                        />
                    ))}
                    {/* The Playing and Finished columns don't fit in a narrow card. */}
                    <span className="text-xs tabular-nums text-muted-foreground @4xl:hidden">
                        {live && stats ? `${getPlayingCount(stats).toLocaleString()} playing, ` : ""}
                        {finishRate === null ? "no finishers yet" : `${finishRate}% finished`}
                    </span>
                </div>

                <TimelineTrack
                    className="@max-4xl:col-span-2 @max-4xl:row-start-2"
                    aria-label={`${formatDate(start, "PPP")} to ${formatDate(end, "PPP")}`}
                    title={`${formatDate(start, "PPP p")} to ${formatDate(end, "PPP p")}`}
                >
                    {bar && (
                        <span
                            className={cn("absolute inset-y-0 rounded-full", live ? "bg-foreground/85" : "bg-muted-foreground/50")}
                            style={{ left: `${bar.left * 100}%`, width: `${bar.width * 100}%` }}
                        />
                    )}
                </TimelineTrack>

                <QuestPlayersCell stats={stats} className="@max-4xl:hidden" />

                <div className="flex justify-end gap-0.5 @max-4xl:col-start-2 @max-4xl:row-start-1 @max-4xl:self-start">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        aria-label={`Edit ${quest.title}`}
                        title="Edit"
                        onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}
                    >
                        <PencilSimpleIcon />
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`More actions for ${quest.title}`}>
                                <DotsThreeIcon weight="bold" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            {live ? (
                                <>
                                    <DropdownMenuItem onClick={extend}>
                                        <ClockIcon /> Extend {QUEST_EXTENSION_DAYS} days
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link to="/admin/quests/$id" params={{ id }} search={{ tab: "players" }}>
                                            <UsersIcon /> Players
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={rerun}>
                                        <CopyIcon /> Rerun as new quest
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem variant="destructive" onClick={() => setConfirm("end")}>
                                        <StopCircleIcon /> End now…
                                    </DropdownMenuItem>
                                </>
                            ) : (
                                <>
                                    <DropdownMenuItem onClick={() => setConfirm("start")}>
                                        <PlayIcon /> Start now…
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                                        <CalendarIcon /> Change dates
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={rerun}>
                                        <CopyIcon /> Copy as new quest
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <ConfirmDialog
                open={confirm === "end"}
                onOpenChange={(open) => !open && setConfirm(null)}
                title={`End ${quest.title} now?`}
                description="Players still on it keep their progress but can no longer finish. You can reopen it later."
                confirmLabel="End quest"
                destructive
                onConfirm={expireNow}
            />
            <ConfirmDialog
                open={confirm === "start"}
                onOpenChange={(open) => !open && setConfirm(null)}
                title={`Start ${quest.title} now?`}
                description={`Players can accept it straight away instead of on ${formatDate(start, "MMM d")}.`}
                confirmLabel="Start now"
                onConfirm={startNow}
            />
        </div>
    );
}

/** Live and scheduled quests on one timeline, with their numbers, problems and actions. */
function NowAndNext({ quests, statsById, footer }: NowAndNextProps) {
    const weeks = getTimelineWeeks();
    const rows = useMemo(() => sortNowAndNext(quests), [quests]);

    return (
        <div data-slot="now-and-next" className="@container flex flex-col gap-2">
            <p className="px-1 pt-1 text-xs text-muted-foreground">
                From a week ago to five weeks ahead, marked weekly. Today is the brighter line.
            </p>

            <div className="overflow-x-auto">
                <div className="flex flex-col gap-2 @4xl:min-w-[54rem]">
                    <div className={cn(ROW_GRID, "items-end px-3 pt-1 text-xs text-muted-foreground")}>
                        <span className="@max-4xl:hidden">Quest</span>
                        {/* In a narrow card only the timeline's dates are labelled, across the full width. */}
                        <div className="relative h-4 @max-4xl:col-span-2">
                            {weeks.map((week, index) => (
                                <span
                                    key={week.position}
                                    className={cn(
                                        "absolute whitespace-nowrap",
                                        index === 0 ? "left-0" : index === weeks.length - 1 ? "right-0" : "-translate-x-1/2",
                                        index === 1 && "font-bold text-foreground",
                                    )}
                                    style={index === 0 || index === weeks.length - 1 ? undefined : { left: `${week.position * 100}%` }}
                                >
                                    {index === 1 ? "Today" : formatDate(week.date, "MMM d")}
                                </span>
                            ))}
                        </div>
                        <span className="@max-4xl:hidden">Players</span>
                        <span className="sr-only">Actions</span>
                    </div>

                    {rows.map((quest) => (
                        <NowAndNextRow key={quest.quest_id} quest={quest} stats={statsById.get(quest.quest_id)} />
                    ))}

                    {rows.length === 0 && !footer && (
                        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                            No live or scheduled quests.
                        </p>
                    )}

                    {footer}
                </div>
            </div>
        </div>
    );
}

export { NowAndNext, ROW_GRID as NOW_AND_NEXT_ROW_GRID, TimelineTrack };
