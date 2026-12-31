import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { addDays, formatDate } from "date-fns";

import type { GuildPlaytimeAnalysis } from "@/api/nexuscore/model";
import { formatPlaytime } from "@/lib/format.ts";
import { comparePeriods, withWeekStarts, type WeekPoint } from "@/components/features/playtime/lib/playtime.ts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { RangeTabs, type RangeOption } from "@/components/admin/range-tabs.tsx";
import {
    ChartTooltipBox,
    ChartTooltipRow,
    TrendWithTooltip,
    axisTick,
    useHoursAxisWidth,
} from "./chart-parts.tsx";

const chartConfig = {
    weekly: { label: "Playtime", color: "var(--chart-4)" },
} satisfies ChartConfig;

type WeeklyRange = "4" | "8" | "26" | "52";

/** The API returns the last 8 weeks; longer ranges need nexuscore#202. */
const RANGES: RangeOption<WeeklyRange>[] = [
    { value: "4", label: "4W" },
    { value: "8", label: "8W" },
    { value: "26", label: "26W", comingSoon: true },
    { value: "52", label: "52W", comingSoon: true },
];

export function WeeklyPlaytimeAreaChart({ className, chartData }: { className?: string; chartData?: GuildPlaytimeAnalysis }) {
    const [range, setRange] = useState<WeeklyRange>("4");
    const newestFirst = chartData?.weekly_playtime ?? [];
    const weeks = useMemo(() => withWeekStarts(newestFirst).slice(0, Number(range)).reverse(), [newestFirst, range]);
    // The last 4 weeks against the 4 before, whatever the range.
    const trend = useMemo(() => comparePeriods(newestFirst, 4), [newestFirst]);
    const axisWidth = useHoursAxisWidth(weeks.map((week) => week.total ?? 0));

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title={
                    <>
                        Weekly Playtime
                        {trend && <TrendWithTooltip trend={trend} period="4w" per="week" versus="the 4 weeks before" />}
                    </>
                }
                description={`Last ${weeks.length} weeks`}
                action={<RangeTabs label="Weekly playtime range" options={RANGES} value={range} onValueChange={setRange} />}
            />

            <ChartContainer className="h-50 w-full" config={chartConfig}>
                <AreaChart accessibilityLayer data={weeks}>
                    <defs>
                        <linearGradient id="gradient-weekly" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-weekly)" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="var(--color-weekly)" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="5 5" />
                    <XAxis
                        dataKey="weekStart"
                        tickLine={{ stroke: "#222222" }}
                        axisLine={false}
                        tickMargin={8}
                        minTickGap={30}
                        interval="preserveStartEnd"
                        tick={axisTick}
                        tickFormatter={(value) => formatDate(new Date(value), "MMM d")}
                    />
                    <YAxis
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                        tickMargin={0}
                        width={axisWidth}
                        tickCount={4}
                        tick={axisTick}
                        tickFormatter={(value) => formatPlaytime(value, "hours")}
                    />
                    <ChartTooltip
                        cursor={{ fill: "var(--muted)", opacity: 0.7 }}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const week: WeekPoint = payload[0].payload;
                            const start = new Date(week.weekStart);
                            return (
                                <ChartTooltipBox title={`${formatDate(start, "MMM d")} – ${formatDate(addDays(start, 6), "MMM d")}`}>
                                    <ChartTooltipRow label="Total playtime" value={formatPlaytime(week.total, "hours")} color={chartConfig.weekly.color} />
                                    <ChartTooltipRow label="Players" value={week.unique_players.toLocaleString()} color="var(--color-emerald-500)" />
                                    <ChartTooltipRow label="Sessions" value={week.total_sessions.toLocaleString()} color="var(--color-violet-400)" />
                                    {week.total_sessions > 0 && week.average_playtime_per_session != null && (
                                        <ChartTooltipRow
                                            label="Avg. / session"
                                            value={formatPlaytime(week.average_playtime_per_session)}
                                            color="var(--color-amber-500)"
                                        />
                                    )}
                                </ChartTooltipBox>
                            );
                        }}
                    />
                    <Area
                        dataKey="total"
                        type="monotone"
                        fill="url(#gradient-weekly)"
                        fillOpacity={1}
                        stroke="var(--color-weekly)"
                        strokeWidth={0.8}
                        dot={false}
                        activeDot={{ r: 3, strokeWidth: 0 }}
                    />
                </AreaChart>
            </ChartContainer>
        </AdminCard>
    );
}
