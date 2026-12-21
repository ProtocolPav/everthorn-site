import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { formatDate, startOfTomorrow } from "date-fns";
import { Link } from "@tanstack/react-router";
import { ArrowClockwiseIcon, CalendarBlankIcon, ChartBarIcon, ClockCounterClockwiseIcon, DotsThreeIcon, MagnifyingGlassIcon, PencilSimpleIcon, TagIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { ClearFiltersButton, FilterBar, FilterCount, FilterOptionsPill, FilterSearch, SortPill } from "@/components/admin/filter-bar.tsx";
import { useQuestSearch } from "@/components/features/quests/search/quest-search.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { QuestTypeTag } from "@/components/features/quests/quest-type-tag.tsx";
import { QuestPlayersCell } from "@/components/features/quests/board/quest-players-cell.tsx";
import { QuestTags } from "@/components/features/quests/quest-tags.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import {
    getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions,
    useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
} from "@/api/nexuscore/quests/quests.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import { getRerunWindow, getYearStripBar, pluralDays } from "@/lib/quest-board.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut } from "@/api/nexuscore/model";

export type PastQuestSort = "newest" | "rate" | "accepts";

export interface PastQuestsState {
    /** "all" or a four-digit year. */
    year: string;
    type: string;
    sort: PastQuestSort;
    /** Words in the title or description. */
    q: string;
}

interface PastQuestsProps {
    /** Quests that have ended. */
    quests: QuestOut[];
    state: PastQuestsState;
    onChange: (updates: Partial<PastQuestsState>) => void;
}

const PAGE_SIZE = 20;
/** Same columns as Now and next, so the two tables line up. */
/** Four columns when the card is wide; when it's narrow, the quest and its actions with the numbers as a line under the title. */
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 @4xl:grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_10rem_4.5rem] @4xl:gap-4";

const TYPE_OPTIONS: { value: string; label: string }[] = [
    { value: "story", label: "Story" },
    { value: "minor", label: "Minor" },
    { value: "weekly", label: "Weekly" },
    { value: "side", label: "Side" },
];

const SORT_OPTIONS: { value: PastQuestSort; label: string }[] = [
    { value: "newest", label: "Newest" },
    { value: "rate", label: "Best finish rate" },
    { value: "accepts", label: "Most accepted" },
];

/** Months marked on the year strip: a faint line at the start of each quarter. */
const QUARTERS = [3, 6, 9];

/**
 * A quest's run on a strip of the year it started in, January to December, so
 * rows line up like a calendar whichever years are listed. A run that carried on
 * past New Year reaches the right edge and fades out.
 */
function YearStrip({ quest }: { quest: QuestOut }) {
    const bar = getYearStripBar(quest);
    return (
        <div
            data-slot="year-strip"
            role="img"
            aria-label={`Ran ${formatDate(new Date(quest.start_time), "MMMM d")} to ${formatDate(new Date(quest.end_time), "MMMM d, yyyy")}`}
            title={`Where the run sits in ${bar.year}`}
            className="relative h-1.5 rounded-full bg-track"
        >
            <span
                className={cn(
                    "absolute inset-y-0 rounded-full bg-foreground/70",
                    bar.continues && "rounded-r-none bg-linear-to-r from-foreground/70 from-60% to-foreground/0",
                )}
                style={{ left: `${bar.left * 100}%`, width: `${bar.width * 100}%` }}
            />
            {QUARTERS.map((month) => (
                <span
                    key={month}
                    aria-hidden="true"
                    className="absolute -inset-y-1 w-px -translate-x-1/2 rounded-full bg-foreground/15"
                    style={{ left: `${(month / 12) * 100}%` }}
                />
            ))}
        </div>
    );
}

function PastQuestRow({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    // Keeps the quest running past its end date: it closes 7 days from now.
    const { resume } = useQuestActions(quest);
    // Each row loads its own numbers; rows load in pages as the list scrolls.
    // TODO(backend): include accepts and finish rate in the quest list response.
    const { data: stats } = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(quest.quest_id);
    const accepted = stats ? stats.total_accepts : null;
    const rate = stats && stats.total_accepts > 0 ? Math.round(stats.completion_rate * 100) : null;
    const id = `${quest.quest_id}`;
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));

    function rerun() {
        const rerunWindow = getRerunWindow(quest, startOfTomorrow());
        openEditor(
            {
                kind: "duplicate",
                sourceId: quest.quest_id,
                range: { start: rerunWindow.start.toISOString(), end: rerunWindow.end.toISOString() },
            },
            { title: `Rerun of ${quest.title}` },
        );
    }

    return (
        <div data-slot="past-quest-row" className={cn(ROW_GRID, rowClasses(false), "min-h-14 py-2.5")}>
            <div className="flex min-w-0 flex-col gap-0.5">
                <Link to="/admin/quests/$id" params={{ id }} className="w-fit max-w-full truncate text-sm font-bold underline-offset-4 hover:underline">
                    {quest.title}
                </Link>
                <span className="flex min-w-0 items-center gap-2">
                    <QuestTypeTag type={quest.quest_type} />
                    <QuestTags tags={quest.tags} className="flex-nowrap" />
                </span>
                {/* The Ran and Players columns don't fit in a narrow card. */}
                <span className="truncate text-xs tabular-nums text-muted-foreground @4xl:hidden">
                    {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")}
                    {accepted ? `, ${accepted.toLocaleString()} accepted` : ""}
                    {rate !== null ? `, ${rate}% finished` : ""}
                </span>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 @max-4xl:hidden">
                <span className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                    <span className="truncate">
                        {formatDate(start, "MMM d")} – {formatDate(end, start.getFullYear() === end.getFullYear() ? "MMM d" : "MMM d, yyyy")}
                    </span>
                    <span className="shrink-0 text-muted-foreground">{pluralDays(days)}</span>
                </span>
                <YearStrip quest={quest} />
            </div>

            <QuestPlayersCell stats={stats} className="@max-4xl:hidden" />

            <div className="flex justify-end gap-0.5 @max-4xl:self-start">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label={`Rerun ${quest.title} as a new quest`}
                    title="Rerun as new quest"
                    onClick={rerun}
                >
                    <ArrowClockwiseIcon />
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`More actions for ${quest.title}`}>
                            <DotsThreeIcon weight="bold" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={rerun}>
                            <ArrowClockwiseIcon /> Rerun as new quest
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={resume}>
                            <ClockCounterClockwiseIcon /> Run {QUEST_EXTENSION_DAYS} more days
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                            <PencilSimpleIcon /> Edit quest
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link to="/admin/quests/$id" params={{ id }} search={{ tab: "results" }}>
                                <ChartBarIcon /> See results
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}

/** Every quest that has ended, by year and month, ready to open or rerun. */
function PastQuests({ quests, state, onChange }: PastQuestsProps) {
    const { openSearch } = useQuestSearch();
    const [limit, setLimit] = useState(PAGE_SIZE);

    // New filters start the list from the top again.
    useEffect(() => {
        setLimit(PAGE_SIZE);
    }, [state.year, state.type, state.sort, state.q]);

    const yearCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const quest of quests) {
            const year = String(new Date(quest.start_time).getFullYear());
            counts.set(year, (counts.get(year) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    }, [quests]);

    const term = state.q.trim().toLowerCase();
    const matching = useMemo(
        () =>
            quests.filter((quest) => {
                if (state.year !== "all" && String(new Date(quest.start_time).getFullYear()) !== state.year) return false;
                if (state.type !== "all" && quest.quest_type !== state.type) return false;
                return !term || `${quest.title} ${quest.description}`.toLowerCase().includes(term);
            }),
        [quests, state.year, state.type, term],
    );
    const narrowed = state.year !== "all" || state.type !== "all" || Boolean(term);

    // Ranking by results needs every matching quest's numbers, not just the rows on screen.
    // TODO(backend): include accepts and finish rate in the quest list response.
    const rankByResults = state.sort !== "newest";
    const statsResults = useQueries({
        queries: matching.map((quest) => ({
            ...getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions(quest.quest_id),
            enabled: rankByResults,
        })),
    });
    const ranking = statsResults.map((result) => result.data);
    const rankingKey = ranking.map((stat) => (stat ? `${stat.quest_id}:${stat.total_accepts}:${stat.completion_rate}` : "-")).join("|");
    const rankingLoading = rankByResults && statsResults.some((result) => result.isLoading);

    const filtered = useMemo(() => {
        const time = (quest: QuestOut) => new Date(quest.start_time).getTime();
        if (!rankByResults) return [...matching].sort((a, b) => time(b) - time(a));
        const score = new Map(
            ranking.filter(Boolean).map((stat) => [stat!.quest_id, state.sort === "rate" ? stat!.completion_rate : stat!.total_accepts]),
        );
        return [...matching].sort((a, b) => (score.get(b.quest_id) ?? -1) - (score.get(a.quest_id) ?? -1) || time(b) - time(a));
    }, [matching, rankByResults, rankingKey, state.sort]); // `ranking` is a new array each render; `rankingKey` tracks it.

    const shown = filtered.slice(0, limit);
    const hasMore = filtered.length > shown.length;
    const loadMore = useCallback(() => setLimit((current) => current + PAGE_SIZE), []);
    const sentinelRef = useInfiniteScroll(hasMore, loadMore, shown.length);

    // Month headings only make sense when the list is in date order.
    const groups = useMemo(() => {
        if (state.sort !== "newest") return [{ label: null as string | null, quests: shown }];
        const byMonth: { label: string | null; quests: QuestOut[] }[] = [];
        for (const quest of shown) {
            const label = formatDate(new Date(quest.start_time), "MMMM yyyy");
            const last = byMonth[byMonth.length - 1];
            if (last?.label === label) last.quests.push(quest);
            else byMonth.push({ label, quests: [quest] });
        }
        return byMonth;
    }, [shown, state.sort]);

    return (
        <div data-slot="past-quests" className="@container flex flex-col gap-2">
            <FilterBar
                className="px-1 pt-1"
                end={
                    <>
                        {narrowed && <ClearFiltersButton onClear={() => onChange({ year: "all", type: "all", q: "" })} />}
                        <FilterCount total={filtered.length} noun="ended" />
                        <SortPill options={SORT_OPTIONS} value={state.sort} onChange={(sort) => onChange({ sort })} />
                    </>
                }
            >
                <FilterSearch
                    value={state.q}
                    onChange={(q) => onChange({ q })}
                    placeholder="Search past quests…"
                    onBackspaceEmpty={() => {
                        if (state.type !== "all") onChange({ type: "all" });
                        else if (state.year !== "all") onChange({ year: "all" });
                    }}
                />
                <FilterOptionsPill
                    label="Year"
                    icon={<CalendarBlankIcon />}
                    single
                    options={yearCounts.map(([year, count]) => ({ value: year, label: year, hint: count }))}
                    selected={state.year === "all" ? [] : [state.year]}
                    onSelectedChange={(next) => onChange({ year: next[0] ?? "all" })}
                />
                <FilterOptionsPill
                    label="Type"
                    icon={<TagIcon />}
                    single
                    options={TYPE_OPTIONS}
                    selected={state.type === "all" ? [] : [state.type]}
                    onSelectedChange={(next) => onChange({ type: next[0] ?? "all" })}
                />
                <Button variant="ghost" size="sm" className="h-8 gap-2 font-normal text-muted-foreground" onClick={openSearch}>
                    <MagnifyingGlassIcon />
                    All quests
                    <Kbd className="@max-4xl:hidden">⌘K</Kbd>
                </Button>
            </FilterBar>

            <div className="overflow-x-auto">
                <div className="flex flex-col gap-2 @4xl:min-w-[54rem]">
                    <div className={cn(ROW_GRID, "px-3 pt-1 text-xs text-muted-foreground @max-4xl:hidden")}>
                        <span>Quest</span>
                        <span className="flex justify-between gap-2"><span>Ran</span><span aria-hidden="true">Jan – Dec</span></span>
                        <span>Players</span>
                        <span className="sr-only">Actions</span>
                    </div>

                    {groups.map((group) => (
                        <div key={group.label ?? "all"} className="flex flex-col gap-2">
                            {group.label && (
                                <h3 className="px-3 pt-2 text-[11px] leading-4 font-bold tracking-wider text-muted-foreground uppercase">
                                    {group.label}
                                </h3>
                            )}
                            {group.quests.map((quest) => (
                                <PastQuestRow key={quest.quest_id} quest={quest} />
                            ))}
                        </div>
                    ))}

                    {rankingLoading && <p className="px-3 py-2 text-xs text-muted-foreground">Loading results to sort by…</p>}

                    {filtered.length === 0 && (
                        <EmptyState
                            icon={<ClockCounterClockwiseIcon />}
                            title="No past quests match"
                            description="Try another year or type, or search every quest with ⌘K."
                            action={
                                narrowed ? (
                                    <Button variant="outline" size="sm" onClick={() => onChange({ year: "all", type: "all", q: "" })}>
                                        Clear filters
                                    </Button>
                                ) : undefined
                            }
                        />
                    )}

                    {/* Scrolling near this shows the next batch. */}
                    <div ref={sentinelRef} className="px-1 pb-1 text-xs text-muted-foreground">
                        {filtered.length > 0 && `Showing ${shown.length.toLocaleString()} of ${filtered.length.toLocaleString()}`}
                    </div>
                </div>
            </div>
        </div>
    );
}

export { PastQuests };
