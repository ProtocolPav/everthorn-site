import { useMemo, useState } from "react";
import { formatDate } from "date-fns";
import { Link } from "@tanstack/react-router";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { QuestTypeBadge } from "@/components/features/quests/quest-type-badge.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { getQuestLifecycle } from "@/lib/quest-lifecycle.ts";
import {
    daysFromNow,
    ENDING_SOON_DAYS,
    getQuestFlags,
    getPlayingCount,
    getTimelineBar,
    getTimelineTicks,
    getTimelineToday,
    pluralDays,
    type QuestFlag,
} from "@/lib/quest-board.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import { cn } from "@/lib/utils.ts";
import { FIX_LINK } from "@/components/features/quests/quest-styles.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

export type NowAndNextFilter = "all" | "attention" | "live" | "scheduled";

interface NowAndNextProps {
    /** Live and scheduled quests. */
    quests: QuestOut[];
    statsById: Map<number, QuestStatisticsOut>;
    filter: NowAndNextFilter;
    onFilterChange: (filter: NowAndNextFilter) => void;
    /** Extra rows after the quests, e.g. the schedule gap. */
    footer?: React.ReactNode;
    /** Problems shown in the footer rather than on a quest, e.g. a schedule gap. They count toward Needs attention. */
    extraAttention?: number;
}

/**
 * Five columns when the card is wide. When it's narrow (a phone, or a tablet with the
 * sidebar open) a row stacks instead: the quest and its actions, then the timeline across
 * the full width. Cells place themselves with @max-4xl:, the card's own width.
 */
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,2fr)_4rem_7.5rem_4.5rem] @4xl:gap-4";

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

function FlagLine({ flag, children }: { flag: QuestFlag; children: React.ReactNode }) {
    return (
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
                className={cn(
                    "rounded px-1.5 py-px text-[11px] font-semibold",
                    flag.kind === "bad"
                        ? "bg-rose-500/10 text-rose-700 ring-1 ring-inset ring-rose-500/40 dark:text-rose-300"
                        : "bg-amber-500/10 text-amber-800 dark:text-amber-300",
                )}
            >
                {flag.text}
            </span>
            {children}
        </span>
    );
}

function NowAndNextRow({ quest, stats }: { quest: QuestOut; stats?: QuestStatisticsOut }) {
    const { openEditor } = useQuestEditor();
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
    const statusTone = live
        ? daysLeft <= ENDING_SOON_DAYS
            ? "text-rose-700 dark:text-rose-300"
            : "text-foreground"
        : "text-amber-800 dark:text-amber-300";
    const finishRate = stats && stats.total_accepts > 0 ? Math.round(stats.completion_rate * 100) : null;

    function rerun() {
        openEditor({ kind: "duplicate", sourceId: quest.quest_id }, { title: `Copy of ${quest.title}` });
    }

    function fix(flag: QuestFlag) {
        if (flag.fix === "extend") extend();
        else openEditor({ kind: "edit", questId: quest.quest_id });
    }

    return (
        <div data-slot="now-and-next-row" className="border-b last:border-b-0">
            <div className={cn(ROW_GRID, "min-h-[3.25rem] px-4 py-2.5 transition-colors hover:bg-muted/30")}>
                <div className="flex min-w-0 flex-col gap-0.5 @max-4xl:col-start-1 @max-4xl:row-start-1">
                    <Link
                        to="/admin/quests/$id"
                        params={{ id }}
                        className="w-fit max-w-full truncate text-sm font-semibold hover:underline underline-offset-4"
                    >
                        {quest.title}
                    </Link>
                    <span className="flex min-w-0 items-center gap-2 text-xs">
                        <QuestTypeBadge short type={quest.quest_type} className="shadow-none" />
                        <span className={cn("shrink-0 font-semibold", statusTone)}>{status}</span>
                        <span className="truncate tabular-nums text-muted-foreground">
                            {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")}
                        </span>
                    </span>
                    {flags.map((flag) => (
                        <FlagLine key={flag.text} flag={flag}>
                            {flag.fix === "results" ? (
                                <Link
                                    to="/admin/quests/$id"
                                    params={{ id }}
                                    search={{ tab: "results" }}
                                    className={FIX_LINK}
                                >
                                    {flag.fixLabel}
                                </Link>
                            ) : (
                                <button type="button" className={FIX_LINK} onClick={() => fix(flag)}>
                                    {flag.fixLabel}
                                </button>
                            )}
                        </FlagLine>
                    ))}
                    {/* The Playing and Finished columns don't fit in a narrow card. */}
                    <span className="text-xs tabular-nums text-muted-foreground @4xl:hidden">
                        {live && stats ? `${getPlayingCount(stats).toLocaleString()} playing, ` : ""}
                        {finishRate === null ? "no finishers yet" : `${finishRate}% finished`}
                    </span>
                </div>

                <div
                    className="relative h-[18px] rounded-[6px] bg-muted/60 @max-4xl:col-span-2 @max-4xl:row-start-2"
                    role="img"
                    aria-label={`${formatDate(start, "PPP")} to ${formatDate(end, "PPP")}`}
                    title={`${formatDate(start, "PPP p")} to ${formatDate(end, "PPP p")}`}
                >
                    <span
                        aria-hidden="true"
                        className="absolute -inset-y-1 w-0.5 bg-foreground/40"
                        style={{ left: `${getTimelineToday() * 100}%` }}
                    />
                    {bar && (
                        <span
                            className={cn("absolute inset-y-[3px] rounded-[3px]", live ? "bg-emerald-500 dark:bg-emerald-400" : "bg-amber-500 dark:bg-amber-400")}
                            style={{ left: `${bar.left * 100}%`, width: `${bar.width * 100}%` }}
                        />
                    )}
                </div>

                <span className="text-right text-sm font-semibold tabular-nums @max-4xl:hidden">
                    {live && stats ? getPlayingCount(stats).toLocaleString() : "—"}
                </span>

                <div className="flex items-center gap-2 @max-4xl:hidden">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full bg-gold" style={{ width: `${finishRate ?? 0}%` }} />
                    </span>
                    <span className="w-9 text-right text-sm tabular-nums">{finishRate === null ? "—" : `${finishRate}%`}</span>
                </div>

                <div className="flex justify-end gap-0.5 @max-4xl:col-start-2 @max-4xl:row-start-1 @max-4xl:self-start">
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
function NowAndNext({ quests, statsById, filter, onFilterChange, footer, extraAttention = 0 }: NowAndNextProps) {
    const ticks = getTimelineTicks();
    const today = getTimelineToday();
    // A date label is dropped when "Today" would sit on top of it.
    const clearOfToday = (position: number) => Math.abs(today - position) > 0.22;

    const groups = useMemo(() => {
        const live = quests.filter((quest) => getQuestLifecycle(quest) === "active");
        const scheduled = quests.filter((quest) => getQuestLifecycle(quest) === "scheduled");
        const attention = quests.filter((quest) => getQuestFlags(quest, statsById.get(quest.quest_id)).length > 0);
        return { all: quests, live, scheduled, attention };
    }, [quests, statsById]);

    const rows = sortNowAndNext(groups[filter]);
    const counts: Record<NowAndNextFilter, number> = {
        all: groups.all.length,
        attention: groups.attention.length + extraAttention,
        live: groups.live.length,
        scheduled: groups.scheduled.length,
    };
    const chips: { value: NowAndNextFilter; label: string }[] = [
        { value: "all", label: "All" },
        { value: "attention", label: "Needs attention" },
        { value: "live", label: "Live" },
        { value: "scheduled", label: "Scheduled" },
    ];

    return (
        <section aria-labelledby="now-and-next-heading" data-slot="now-and-next" className="@container overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
                <h2 id="now-and-next-heading" className="text-sm font-semibold tracking-normal">Now and next</h2>
                <Tabs value={filter} onValueChange={(value) => onFilterChange(value as NowAndNextFilter)}>
                    <TabsList aria-label="Show">
                        {chips.map((chip) => (
                            <TabsTrigger key={chip.value} value={chip.value}>
                                {chip.label}
                                <span
                                    className={cn(
                                        "tabular-nums",
                                        chip.value === "attention" && counts.attention > 0
                                            ? "text-rose-700 dark:text-rose-300"
                                            : "text-muted-foreground",
                                    )}
                                >
                                    {counts[chip.value]}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <span className="ml-auto flex gap-3.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />Live</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm bg-amber-500 dark:bg-amber-400" aria-hidden="true" />Scheduled</span>
                </span>
            </div>

            <div className="overflow-x-auto">
                <div className="@4xl:min-w-[54rem]">
                    <div className={cn(ROW_GRID, "items-end border-b px-4 py-2 text-xs text-muted-foreground")}>
                        <span className="@max-4xl:hidden">Quest</span>
                        {/* In a narrow card only the timeline's dates are labelled, across the full width. */}
                        <div className="relative h-4 @max-4xl:col-span-2">
                            {clearOfToday(0) && <span className="absolute left-0">{formatDate(ticks.start, "MMM d")}</span>}
                            <span className="absolute -translate-x-1/2 font-bold text-foreground" style={{ left: `${today * 100}%` }}>
                                Today
                            </span>
                            {clearOfToday(0.5) && (
                                <span className="absolute left-1/2 -translate-x-1/2">{formatDate(ticks.middle, "MMM d")}</span>
                            )}
                            {clearOfToday(1) && <span className="absolute right-0">{formatDate(ticks.end, "MMM d")}</span>}
                        </div>
                        <span className="text-right @max-4xl:hidden">Playing</span>
                        <span className="@max-4xl:hidden">Finished</span>
                        <span className="text-right @max-4xl:hidden">Actions</span>
                    </div>

                    {rows.map((quest) => (
                        <NowAndNextRow key={quest.quest_id} quest={quest} stats={statsById.get(quest.quest_id)} />
                    ))}

                    {rows.length === 0 && !footer && (
                        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                            {filter === "attention" ? "Nothing needs your attention right now." : "No quests here yet."}
                        </p>
                    )}

                    {footer}
                </div>
            </div>
        </section>
    );
}

export { NowAndNext, ROW_GRID as NOW_AND_NEXT_ROW_GRID };
