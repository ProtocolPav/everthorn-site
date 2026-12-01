import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDate } from "date-fns";
import { Link } from "@tanstack/react-router";
import { MagnifyingGlassIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { SegmentedControl } from "@/components/common/segmented-control.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { QuestTypeBadge } from "@/components/features/quests/quest-type-badge.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet } from "@/api/nexuscore/quests/quests.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { matchesQuestQuery } from "@/lib/quest-lifecycle.ts";
import { getRerunWindow } from "@/lib/quest-board.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut } from "@/api/nexuscore/model";

export type PastQuestSort = "newest" | "oldest" | "name";

export interface PastQuestsState {
    /** "all" or a four-digit year. */
    year: string;
    type: string;
    query: string;
    sort: PastQuestSort;
}

interface PastQuestsProps {
    /** Quests that have ended. */
    quests: QuestOut[];
    state: PastQuestsState;
    onChange: (updates: Partial<PastQuestsState>) => void;
}

const PAGE_SIZE = 20;
const ROW_GRID = "grid grid-cols-[minmax(0,2fr)_6.5rem_9.5rem_4.5rem_8rem_7.5rem] items-center gap-3.5";

const TYPE_OPTIONS: { value: string; label: string }[] = [
    { value: "all", label: "All" },
    { value: "story", label: "Story" },
    { value: "minor", label: "Minor" },
    { value: "weekly", label: "Weekly" },
];

const SORT_OPTIONS: { value: PastQuestSort; label: string }[] = [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "name", label: "Name" },
];

/** Tomorrow at midnight: where a rerun of an old quest starts by default. */
function tomorrow(): Date {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    date.setHours(0, 0, 0, 0);
    return date;
}

function PastQuestRow({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    // Each row loads its own numbers; rows load in pages as the list scrolls.
    // TODO(backend): include accepts and finish rate in the quest list response.
    const { data: stats } = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(quest.quest_id);
    const rate = stats && stats.total_accepts > 0 ? Math.round(stats.completion_rate * 100) : null;

    function rerun() {
        const window = getRerunWindow(quest, tomorrow());
        openEditor(
            {
                kind: "duplicate",
                sourceId: quest.quest_id,
                range: { start: window.start.toISOString(), end: window.end.toISOString() },
            },
            { title: `Rerun of ${quest.title}` },
        );
    }

    return (
        <div data-slot="past-quest-row" className={cn(ROW_GRID, "border-b px-4 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30")}>
            <div className="flex min-w-0 flex-col">
                <Link
                    to="/admin/quests/$id"
                    params={{ id: `${quest.quest_id}` }}
                    className="w-fit max-w-full truncate font-semibold underline-offset-4 hover:underline"
                >
                    {quest.title}
                </Link>
                <span className="truncate text-xs text-muted-foreground">
                    #{quest.quest_id}
                    {quest.tags.length > 0 && <>&ensp;{quest.tags.join(", ")}</>}
                </span>
            </div>
            <QuestTypeBadge short type={quest.quest_type} className="w-fit shadow-none" />
            <span className="text-xs tabular-nums text-muted-foreground">
                {formatDate(new Date(quest.start_time), "MMM d")} – {formatDate(new Date(quest.end_time), "MMM d")}
            </span>
            <span className="text-right text-sm tabular-nums">{stats ? stats.total_accepts.toLocaleString() : "—"}</span>
            <div className="flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full bg-amber-500" style={{ width: `${rate ?? 0}%` }} />
                </span>
                <span className="w-9 text-right text-sm tabular-nums">{rate === null ? "—" : `${rate}%`}</span>
            </div>
            <div className="flex justify-end gap-1">
                <Button size="sm" variant="outline" onClick={rerun}>
                    Rerun
                </Button>
                <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Edit ${quest.title}`}
                    title="Edit"
                    onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}
                >
                    <PencilSimpleIcon />
                </Button>
            </div>
        </div>
    );
}

/** Every quest that has ended, by year and month, ready to open or rerun. */
function PastQuests({ quests, state, onChange }: PastQuestsProps) {
    const [limit, setLimit] = useState(PAGE_SIZE);

    // New filters start the list from the top again.
    useEffect(() => {
        setLimit(PAGE_SIZE);
    }, [state.year, state.type, state.query, state.sort]);

    const yearCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const quest of quests) {
            const year = String(new Date(quest.start_time).getFullYear());
            counts.set(year, (counts.get(year) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    }, [quests]);

    const filtered = useMemo(() => {
        const list = quests.filter((quest) => {
            if (state.year !== "all" && String(new Date(quest.start_time).getFullYear()) !== state.year) return false;
            if (state.type !== "all" && quest.quest_type !== state.type) return false;
            return matchesQuestQuery(quest, state.query);
        });
        const time = (quest: QuestOut) => new Date(quest.start_time).getTime();
        return list.sort((a, b) => {
            if (state.sort === "name") return a.title.localeCompare(b.title);
            if (state.sort === "oldest") return time(a) - time(b);
            return time(b) - time(a);
        });
    }, [quests, state.year, state.type, state.query, state.sort]);

    const shown = filtered.slice(0, limit);
    const hasMore = filtered.length > shown.length;
    const loadMore = useCallback(() => setLimit((current) => current + PAGE_SIZE), []);
    const sentinelRef = useInfiniteScroll(hasMore, loadMore, shown.length);

    // Month headings only make sense when the list is in date order.
    const groups = useMemo(() => {
        if (state.sort === "name") return [{ label: null as string | null, quests: shown }];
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
        <section aria-labelledby="past-quests-heading" data-slot="past-quests" className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2 id="past-quests-heading" className="text-lg font-bold">Past quests</h2>
                <p className="text-sm text-muted-foreground">
                    Open one for its results, or rerun it as a new quest with the same objectives and rewards.
                </p>
            </div>

            <div className="flex flex-wrap items-start gap-5">
                <nav aria-label="Jump to year" className="flex max-w-48 flex-[1_1_9rem] flex-col gap-0.5">
                    {[["all", quests.length] as const, ...yearCounts].map(([year, count]) => (
                        <button
                            key={year}
                            type="button"
                            aria-pressed={state.year === year}
                            onClick={() => onChange({ year })}
                            className={cn(
                                "flex h-10 items-center justify-between rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                                state.year === year && "bg-muted font-semibold text-foreground",
                            )}
                        >
                            <span>{year === "all" ? "All years" : year}</span>
                            <span className="font-normal tabular-nums text-muted-foreground">{count}</span>
                        </button>
                    ))}
                </nav>

                <div className="min-w-0 flex-[999_1_40rem] overflow-hidden rounded-xl border bg-card">
                    <div className="flex flex-wrap items-center gap-2.5 border-b px-4 py-3">
                        <InputGroup className="h-10 flex-[1_1_14rem]">
                            <InputGroupAddon>
                                <MagnifyingGlassIcon />
                            </InputGroupAddon>
                            <InputGroupInput
                                type="search"
                                aria-label="Filter past quests"
                                placeholder="Title, tag, description or #ID"
                                value={state.query}
                                onChange={(event) => onChange({ query: event.target.value })}
                            />
                        </InputGroup>
                        <SegmentedControl
                            label="Type"
                            value={state.type}
                            options={TYPE_OPTIONS}
                            onChange={(type) => onChange({ type })}
                        />
                        <SegmentedControl
                            label="Sort"
                            value={state.sort}
                            options={SORT_OPTIONS}
                            onChange={(sort) => onChange({ sort })}
                        />
                    </div>

                    <div className="overflow-x-auto">
                        <div className="min-w-[48rem]">
                            <div className={cn(ROW_GRID, "border-b px-4 py-2.5 text-xs text-muted-foreground")}>
                                <span>Quest</span>
                                <span>Type</span>
                                <span>Ran</span>
                                <span className="text-right">Accepted</span>
                                <span>Finished</span>
                                <span className="text-right">Actions</span>
                            </div>

                            {groups.map((group) => (
                                <div key={group.label ?? "all"}>
                                    {group.label && (
                                        <h3 className="px-4 pb-1.5 pt-3.5 text-xs font-bold text-muted-foreground">{group.label}</h3>
                                    )}
                                    {group.quests.map((quest) => (
                                        <PastQuestRow key={quest.quest_id} quest={quest} />
                                    ))}
                                </div>
                            ))}

                            {filtered.length === 0 && (
                                <div className="px-5 py-10 text-center">
                                    <p className="font-semibold">No past quests match.</p>
                                    <p className="mt-1 text-sm text-muted-foreground">Try All years, or clear the search.</p>
                                </div>
                            )}

                            {hasMore && <div ref={sentinelRef} className="h-8" aria-hidden="true" />}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export { PastQuests };
