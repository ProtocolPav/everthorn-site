import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatDate } from "date-fns";

import type { GuildDailyPlaytime, GuildPlaytimeAnalysis } from "@/api/nexuscore/model";
import { formatPlaytime } from "@/lib/format.ts";
import { comparePeriods } from "@/components/features/playtime/lib/playtime.ts";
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
    daily: { label: "Playtime", color: "var(--chart-1)" },
} satisfies ChartConfig;

type DailyRange = "7" | "14" | "30";

/** The API returns the last 14 days; 30 needs nexuscore#202. */
const RANGES: RangeOption<DailyRange>[] = [
    { value: "7", label: "7D" },
    { value: "14", label: "14D" },
    { value: "30", label: "30D", comingSoon: true },
];

export function DailyPlaytimeAreaChart({ className, chartData }: { className?: string; chartData?: GuildPlaytimeAnalysis }) {
    const [range, setRange] = useState<DailyRange>("7");
    const newestFirst = chartData?.daily_playtime ?? [];
    const days = useMemo(() => newestFirst.slice(0, Number(range)).reverse(), [newestFirst, range]);
    // This week against last week, whatever the range.
    const trend = useMemo(() => comparePeriods(newestFirst, 7), [newestFirst]);
    const axisWidth = useHoursAxisWidth(days.map((day) => day.total ?? 0));

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title={
                    <>
                        Daily Playtime
                        {trend && <TrendWithTooltip trend={trend} period="7d" per="day" versus="last week" />}
                    </>
                }
                description={`Last ${days.length} days`}
                action={<RangeTabs label="Daily playtime range" options={RANGES} value={range} onValueChange={setRange} />}
            />

            <ChartContainer className="h-50 w-full" config={chartConfig}>
                <AreaChart accessibilityLayer data={days}>
                    <defs>
                        <linearGradient id="gradient-daily" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-daily)" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="var(--color-daily)" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="5 5" />
                    <XAxis
                        dataKey="day"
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
                        content={({ active, payload, label }) => {
                            if (!active || !payload?.length) return null;
                            const day: GuildDailyPlaytime = payload[0].payload;
                            return (
                                <ChartTooltipBox title={formatDate(new Date(label as string), "EEE, MMM d")}>
                                    <ChartTooltipRow label="Total playtime" value={formatPlaytime(day.total)} color={chartConfig.daily.color} />
                                    <ChartTooltipRow label="Players" value={day.unique_players.toLocaleString()} color="var(--color-emerald-500)" />
                                    <ChartTooltipRow label="Sessions" value={day.total_sessions.toLocaleString()} color="var(--color-violet-400)" />
                                    {day.total_sessions > 0 && (
                                        <ChartTooltipRow
                                            label="Avg. / session"
                                            value={formatPlaytime(day.average_playtime_per_session)}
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
                        fill="url(#gradient-daily)"
                        fillOpacity={1}
                        stroke="var(--color-daily)"
                        strokeWidth={0.8}
                        dot={false}
                        activeDot={{ r: 3, strokeWidth: 0 }}
                    />
                </AreaChart>
            </ChartContainer>
        </AdminCard>
    );
}
