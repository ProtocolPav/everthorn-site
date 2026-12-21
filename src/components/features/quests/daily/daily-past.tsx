import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, XAxis } from "recharts";
import { ClockCounterClockwiseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { DateTile, rowClasses } from "@/components/admin/item-row.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { DailyObjectiveText, formatUtc } from "@/components/features/quests/daily/daily-parts.tsx";
import { DailyActionsMenu } from "@/components/features/quests/daily/daily-actions-menu.tsx";
import {
    getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions,
    useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet,
} from "@/api/nexuscore/quests/quests.ts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

const PAGE_SIZE = 20;
const CHART_DAYS = 30;
const ROW_GRID = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 @3xl:grid-cols-[auto_minmax(0,1.6fr)_3rem_minmax(8rem,1fr)_3.5rem_4rem]";

/** The UTC date a daily is for: the day it opened. */
function dailyDate(quest: QuestOut): string {
    return quest.start_time.slice(0, 10);
}

/** Monday of the UTC week a date falls in. */
function weekStart(date: string): string {
    const day = new Date(`${date}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    return day.toISOString().slice(0, 10);
}

function weekLabel(start: string, newest: string): string {
    const end = new Date(`${start}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 6);
    const range = `${formatUtc(`${start}T00:00:00Z`, { day: "numeric", month: "short" })} – ${formatUtc(end, { day: "numeric", month: "short" })}`;
    if (start === weekStart(newest)) return `This week · ${range}`;
    return range;
}

function rateTone(rate: number): string {
    if (rate < 40) return "bg-red-500";
    if (rate < 50) return "bg-amber-500";
    return "bg-green-500";
}

/** The month's numbers and a bar per day: how many took each daily and how many finished it. */
function PastChart({ quests, stats }: { quests: QuestOut[]; stats: (QuestStatisticsOut | undefined)[] }) {
    const data = quests
        .map((quest, index) => ({
            day: formatUtc(quest.start_time, { day: "numeric", month: "short" }),
            took: stats[index]?.total_accepts ?? 0,
            finished: stats[index]?.total_completed ?? 0,
        }))
        .reverse();
    const took = data.reduce((sum, entry) => sum + entry.took, 0);
    const finished = data.reduce((sum, entry) => sum + entry.finished, 0);
    const best = data.reduce((top, entry) => (entry.took > top.took ? entry : top), { day: "—", took: 0, finished: 0 });
    const config = {
        took: { label: "Took", color: "var(--muted-foreground)" },
        finished: { label: "Finished", color: "var(--color-green-500)" },
    } satisfies ChartConfig;

    return (
        <div className="grid gap-4 rounded-xl bg-row p-4 @3xl:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="flex flex-col gap-3">
                <div>
                    <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Finish rate</span>
                    <p className="text-2xl text-green-500 tabular-nums">{took > 0 ? `${Math.round((finished / took) * 100)}%` : "—"}</p>
                    <p className="text-xs text-muted-foreground">last {CHART_DAYS} days</p>
                </div>
                <div>
                    <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Took per day</span>
                    <p className="text-2xl tabular-nums">{data.length > 0 ? Math.round(took / data.length) : "—"}</p>
                    <p className="text-xs text-muted-foreground">Best: {best.day}, {best.took}</p>
                </div>
            </div>
            <ChartContainer config={config} className="aspect-auto h-36 w-full" aria-label="Took and finished per day">
                <BarChart data={data} barGap={-14} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                    <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={40} fontSize={11} />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                    <Bar dataKey="took" fill="var(--color-took)" fillOpacity={0.35} radius={3} barSize={14} />
                    <Bar dataKey="finished" fill="var(--color-finished)" radius={3} barSize={14} />
                </BarChart>
            </ChartContainer>
        </div>
    );
}

function PastDailyRow({ quest }: { quest: QuestOut }) {
    const { data: stats } = useGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGet(quest.quest_id);
    const took = stats?.total_accepts ?? 0;
    const rate = stats && took > 0 ? Math.round(stats.completion_rate * 100) : null;
    const date = dailyDate(quest);
    const [objective] = quest.objectives;

    return (
        <div data-slot="past-daily-row" className={cn(ROW_GRID, rowClasses(false), "px-3 py-2")}>
            <DateTile date={`${date}T00:00:00Z`} top="weekday" utc />
            <div className="flex min-w-0 flex-col gap-0.5">
                <Link to="/admin/quests/$id" params={{ id: `${quest.quest_id}` }} className="truncate text-sm font-bold underline-offset-4 hover:underline">
                    {quest.title}
                </Link>
                {objective && <DailyObjectiveText objective={objective} className="truncate text-xs" />}
                <span className="text-xs tabular-nums text-muted-foreground @3xl:hidden">
                    {took} took{rate !== null ? ` · ${rate}% finished` : ""}
                </span>
            </div>
            <span className="text-right text-sm tabular-nums @max-3xl:hidden">{took || "—"}</span>
            <div className="flex items-center gap-2 @max-3xl:hidden">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                    {rate !== null && <span className={cn("block h-full rounded-full", rateTone(rate))} style={{ width: `${rate}%` }} />}
                </span>
                <span className="w-9 text-right text-sm tabular-nums">{rate === null ? "—" : `${rate}%`}</span>
            </div>
            <span className="text-right text-xs tabular-nums text-muted-foreground @max-3xl:hidden">
                {stats?.median_completion_time_seconds ? formatShortDuration(stats.median_completion_time_seconds) : "—"}
            </span>
            <div className="flex justify-end">
                <DailyActionsMenu daily={{ quest_date: date, template_id: null, quest }} canReroll={false} />
            </div>
        </div>
    );
}

interface DailyPastProps {
    /** Dailies that have closed, any order. */
    quests: QuestOut[];
}

/** Closed dailies, newest first, grouped by week, with the last month as a chart. */
function DailyPast({ quests }: DailyPastProps) {
    const [query, setQuery] = useState("");
    const [shownCount, setShownCount] = useState(PAGE_SIZE);
    const sorted = useMemo(() => [...quests].sort((a, b) => b.start_time.localeCompare(a.start_time)), [quests]);
    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return needle ? sorted.filter((quest) => quest.title.toLowerCase().includes(needle)) : sorted;
    }, [sorted, query]);

    useEffect(() => setShownCount(PAGE_SIZE), [query]);

    const recent = sorted.slice(0, CHART_DAYS);
    const recentStats = useQueries({
        queries: recent.map((quest) => getGetQuestStatisticsV1GuildsMeQuestsQuestIdStatisticsGetQueryOptions(quest.quest_id)),
    }).map((result) => result.data);

    const shown = filtered.slice(0, shownCount);
    const hasMore = shown.length < filtered.length;
    const loadMore = useCallback(() => setShownCount((count) => count + PAGE_SIZE), []);
    const sentinelRef = useInfiniteScroll(hasMore, loadMore, shown.length);

    const groups = useMemo(() => {
        const byWeek: { start: string; quests: QuestOut[] }[] = [];
        for (const quest of shown) {
            const start = weekStart(dailyDate(quest));
            const last = byWeek[byWeek.length - 1];
            if (last?.start === start) last.quests.push(quest);
            else byWeek.push({ start, quests: [quest] });
        }
        return byWeek;
    }, [shown]);

    if (quests.length === 0) {
        return <EmptyState icon={<ClockCounterClockwiseIcon />} title="No closed dailies yet" description="Each day's daily shows up here once it closes." />;
    }

    const newest = dailyDate(sorted[0]);
    return (
        <div data-slot="daily-past" className="@container flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
                <p className="text-xs text-muted-foreground">Closed dailies, newest first. Times are UTC.</p>
                <InputGroup className="h-8 w-full max-w-64">
                    <InputGroupAddon>
                        <MagnifyingGlassIcon />
                    </InputGroupAddon>
                    <InputGroupInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles" aria-label="Search past dailies" />
                </InputGroup>
            </div>

            <PastChart quests={recent} stats={recentStats} />

            <div className={cn(ROW_GRID, "px-3 text-xs text-muted-foreground @max-3xl:hidden")}>
                <span className="w-10">Day</span>
                <span>Quest</span>
                <span className="text-right">Took</span>
                <span>Finished</span>
                <span className="text-right">Median</span>
                <span className="sr-only">Actions</span>
            </div>

            {groups.map((group) => (
                <div key={group.start} className="flex flex-col gap-1.5">
                    <h3 className="px-3 pt-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{weekLabel(group.start, newest)}</h3>
                    {group.quests.map((quest) => (
                        <PastDailyRow key={quest.quest_id} quest={quest} />
                    ))}
                </div>
            ))}

            {filtered.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nothing matches “{query}”.</p>}

            <div ref={sentinelRef} className="px-1 text-xs text-muted-foreground">
                {hasMore ? "Loading more…" : `Showing ${shown.length} of ${filtered.length}`}
            </div>
        </div>
    );
}

export { DailyPast };
