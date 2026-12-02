import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { formatDate, startOfTomorrow } from "date-fns";
import { Link } from "@tanstack/react-router";
import { ArrowClockwiseIcon, ChartBarIcon, ClockCounterClockwiseIcon, DotsThreeIcon, MagnifyingGlassIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { FilterMenu } from "@/components/common/filter-menu.tsx";
import { useQuestSearch } from "@/components/features/quests/search/quest-search.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { QuestTypeBadge } from "@/components/features/quests/quest-type-badge.tsx";
import { QuestTags } from "@/components/features/quests/quest-tags.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import {
    getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions,
    useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
} from "@/api/nexuscore/quests/quests.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { useQuestActions } from "@/hooks/use-quest-actions.ts";
import { QUEST_EXTENSION_DAYS } from "@/config/quests/constants.ts";
import { getRerunWindow, pluralDays } from "@/lib/quest-board.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut } from "@/api/nexuscore/model";

export type PastQuestSort = "newest" | "rate" | "accepts";

export interface PastQuestsState {
    /** "all" or a four-digit year. */
    year: string;
    type: string;
    sort: PastQuestSort;
}

interface PastQuestsProps {
    /** Quests that have ended. */
    quests: QuestOut[];
    state: PastQuestsState;
    onChange: (updates: Partial<PastQuestsState>) => void;
}

const PAGE_SIZE = 20;
/** Same columns as Now and next, so the two tables line up. */
/** Five columns when the card is wide; when it's narrow, the quest and its actions with the numbers as a line under the title. */
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,2fr)_4rem_7.5rem_4.5rem] @4xl:gap-4";

const TYPE_OPTIONS: { value: string; label: string }[] = [
    { value: "all", label: "All types" },
    { value: "story", label: "Story" },
    { value: "minor", label: "Minor" },
    { value: "weekly", label: "Weekly" },
];

const SORT_OPTIONS: { value: PastQuestSort; label: string }[] = [
    { value: "newest", label: "Newest" },
    { value: "rate", label: "Best finish rate" },
    { value: "accepts", label: "Most accepted" },
];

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
        <div data-slot="past-quest-row" className={cn(ROW_GRID, "min-h-[3.25rem] border-b px-4 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30")}>
            <div className="flex min-w-0 flex-col gap-0.5">
                <Link to="/admin/quests/$id" params={{ id }} className="w-fit max-w-full truncate text-sm font-semibold underline-offset-4 hover:underline">
                    {quest.title}
                </Link>
                <span className="flex min-w-0 items-center gap-2">
                    <QuestTypeBadge short type={quest.quest_type} className="shadow-none" />
                    <QuestTags tags={quest.tags} className="flex-nowrap" />
                </span>
                {/* The Ran, Accepted and Finished columns don't fit in a narrow card. */}
                <span className="truncate text-xs tabular-nums text-muted-foreground @4xl:hidden">
                    {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")}
                    {accepted ? `, ${accepted.toLocaleString()} accepted` : ""}
                    {rate !== null ? `, ${rate}% finished` : ""}
                </span>
            </div>

            <div className="flex min-w-0 flex-col gap-0.5 @max-4xl:hidden">
                <span className="truncate text-[13px] tabular-nums">
                    {formatDate(start, "MMM d")} – {formatDate(end, start.getFullYear() === end.getFullYear() ? "MMM d" : "MMM d, yyyy")}
                </span>
                <span className="text-xs text-muted-foreground">{pluralDays(days)}</span>
            </div>

            <span className={cn("text-right text-sm font-semibold tabular-nums @max-4xl:hidden", !accepted && "font-normal text-muted-foreground")}>
                {accepted ? accepted.toLocaleString() : "—"}
            </span>

            <div className="flex items-center gap-2 @max-4xl:hidden">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full bg-gold" style={{ width: `${rate ?? 0}%` }} />
                </span>
                <span className={cn("w-9 text-right text-sm tabular-nums", rate === null && "text-muted-foreground")}>
                    {rate === null ? "—" : `${rate}%`}
                </span>
            </div>

            <div className="flex justify-end gap-0.5 @max-4xl:self-start">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-lapis-ink hover:bg-lapis-soft hover:text-lapis-ink"
                    aria-label={`Rerun ${quest.title} as a new quest`}
                    title="Rerun as new quest"
                    onClick={rerun}
                >
                    <ArrowClockwiseIcon />
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${quest.title}`}>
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
    }, [state.year, state.type, state.sort]);

    const yearCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const quest of quests) {
            const year = String(new Date(quest.start_time).getFullYear());
            counts.set(year, (counts.get(year) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    }, [quests]);

    const matching = useMemo(
        () =>
            quests.filter((quest) => {
                if (state.year !== "all" && String(new Date(quest.start_time).getFullYear()) !== state.year) return false;
                return state.type === "all" || quest.quest_type === state.type;
            }),
        [quests, state.year, state.type],
    );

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
        <section aria-labelledby="past-quests-heading" data-slot="past-quests" className="@container overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
                <h2 id="past-quests-heading" className="mr-1 text-sm font-semibold tracking-normal">Past quests</h2>
                <FilterMenu
                    label="Year"
                    value={state.year}
                    onChange={(year) => onChange({ year })}
                    options={[
                        { value: "all", label: "All years", hint: quests.length },
                        ...yearCounts.map(([year, count]) => ({ value: year, label: year, hint: count })),
                    ]}
                />
                <FilterMenu label="Type" value={state.type} onChange={(type) => onChange({ type })} options={TYPE_OPTIONS} />
                <FilterMenu label="Sort" value={state.sort} onChange={(sort) => onChange({ sort })} options={SORT_OPTIONS} />
                <Button variant="ghost" size="sm" className="ml-auto gap-2 text-muted-foreground" onClick={openSearch}>
                    <MagnifyingGlassIcon />
                    Search all quests
                    <Kbd className="@max-4xl:hidden">⌘K</Kbd>
                </Button>
            </div>

            <ScrollArea horizontal viewportClassName="max-h-[min(36rem,65vh)]">
                <div className="@4xl:min-w-[54rem]">
                    <div className={cn(ROW_GRID, "sticky top-0 z-10 border-b bg-card px-4 py-2 text-xs text-muted-foreground @max-4xl:hidden")}>
                        <span>Quest</span>
                        <span>Ran</span>
                        <span className="text-right">Accepted</span>
                        <span>Finished</span>
                        <span className="text-right">Actions</span>
                    </div>

                    {groups.map((group) => (
                        <div key={group.label ?? "all"}>
                            {group.label && (
                                <h3 className="border-b bg-muted/40 px-4 py-1 text-[11px] font-medium tracking-normal text-muted-foreground">
                                    {group.label}
                                </h3>
                            )}
                            {group.quests.map((quest) => (
                                <PastQuestRow key={quest.quest_id} quest={quest} />
                            ))}
                        </div>
                    ))}

                    {rankingLoading && (
                        <p className="px-4 py-2 text-xs text-muted-foreground">Loading results to sort by…</p>
                    )}

                    {filtered.length === 0 && (
                        <div className="px-5 py-10 text-center">
                            <p className="font-semibold">No past quests match.</p>
                            <p className="mt-1 text-sm text-muted-foreground">Try another year or type, or search every quest with ⌘K.</p>
                        </div>
                    )}

                    {hasMore && <div ref={sentinelRef} className="h-8" aria-hidden="true" />}
                </div>
            </ScrollArea>
        </section>
    );
}

export { PastQuests };
