import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatDate } from "date-fns";

import type { GuildDailyPlaytime, GuildMonthlyPlaytime, GuildPlaytimeAnalysis } from "@/api/nexuscore/model";
import { formatPlaytime } from "@/lib/format.ts";
import { comparePeriods } from "@/components/features/playtime/lib/playtime.ts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { RangeTabs, type RangeOption } from "@/components/admin/range-tabs.tsx";
import { ChartTooltipBox, ChartTooltipRow, TrendWithTooltip, axisTick, useHoursAxisWidth } from "./chart-parts.tsx";

const chartConfig = {
    total: {
        label: "Total",
        color: "var(--chart-2)",
    },
    predicted: {
        label: "Predicted",
        color: "var(--chart-3)",
    },
} satisfies ChartConfig;

type MonthlyRange = "6" | "12" | "24";

/** The API returns this month and the 12 before it; 24 needs nexuscore#202. */
const RANGES: RangeOption<MonthlyRange>[] = [
    { value: "6", label: "6M" },
    { value: "12", label: "12M" },
    { value: "24", label: "24M", comingSoon: true },
];

interface MonthlyDataWithPrediction extends GuildMonthlyPlaytime {
    predicted?: number;
}

function buildMonthlyDataWithPrediction(
    monthlyPlaytime: GuildMonthlyPlaytime[],
    dailyPlaytime: GuildDailyPlaytime[],
): MonthlyDataWithPrediction[] {
    const data: MonthlyDataWithPrediction[] = monthlyPlaytime.slice().reverse();
    if (data.length === 0) return data;

    const now = new Date();
    const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysElapsed = now.getDate();
    const daysRemaining = Math.max(0, totalDaysInMonth - daysElapsed);

    if (daysRemaining === 0) return data;

    // Signal 1: Recent daily average (last 7 days) — captures current momentum
    const recentDays = dailyPlaytime.slice(0, 7);
    const recentDailyAvg =
        recentDays.length > 0
            ? recentDays.reduce((s, d) => s + (d.total ?? 0), 0) / recentDays.length
            : 0;

    // Signal 2: This month's daily run rate so far — what the current month is actually pacing at
    const currentMonthTotal = data[data.length - 1]?.total ?? 0;
    const currentMonthDailyRate = daysElapsed > 0 ? currentMonthTotal / daysElapsed : 0;

    // Signal 3: Same month last year (if available) — captures seasonal patterns
    // monthly_playtime is ordered newest first, so index 12 = same month last year
    const sameMonthLastYear = monthlyPlaytime[12]?.total ?? null;
    const sameMonthLastYearDailyRate =
        sameMonthLastYear !== null ? sameMonthLastYear / totalDaysInMonth : null;

    // Weighted blend — recent momentum matters most, current pace second, seasonality third
    // If we're early in the month (< 7 days), trust recent daily avg more
    // If we're late in the month (> 20 days), trust current month rate more
    const monthProgress = daysElapsed / totalDaysInMonth;
    const recentWeight    = Math.max(0.2, 0.6 - monthProgress * 0.4); // 0.6 → 0.2 as month progresses
    const currentWeight   = Math.min(0.6, 0.2 + monthProgress * 0.4); // 0.2 → 0.6 as month progresses
    const seasonalWeight  = sameMonthLastYearDailyRate !== null ? 0.2 : 0;

    const totalWeight = recentWeight + currentWeight + seasonalWeight;

    const blendedDailyRate =
        (recentDailyAvg * recentWeight +
            currentMonthDailyRate * currentWeight +
            (sameMonthLastYearDailyRate ?? 0) * seasonalWeight) / totalWeight;

    const predicted = blendedDailyRate * daysRemaining;

    const lastIndex = data.length - 1;
    data[lastIndex] = {
        ...data[lastIndex],
        predicted: Math.max(0, predicted),
    };

    return data;
}

export function MonthlyPlaytimeBarChart({ className, chartData }: { className?: string; chartData?: GuildPlaytimeAnalysis }) {
    const [range, setRange] = useState<MonthlyRange>("12");
    const allMonths = useMemo(
        () => buildMonthlyDataWithPrediction(chartData?.monthly_playtime ?? [], chartData?.daily_playtime ?? []),
        [chartData],
    );
    const months = useMemo(() => allMonths.slice(-Number(range)), [allMonths, range]);
    // The last 3 months against the 3 before, whatever the range.
    const trend = useMemo(() => comparePeriods(chartData?.monthly_playtime ?? [], 3), [chartData]);
    const axisWidth = useHoursAxisWidth(months.map((month) => (month.total ?? 0) + (month.predicted ?? 0)));

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title={
                    <>
                        Monthly Playtime
                        {trend && <TrendWithTooltip trend={trend} period="3mo" per="month" versus="the 3 months before" />}
                    </>
                }
                description={`Last ${months.length} months`}
                action={<RangeTabs label="Monthly playtime range" options={RANGES} value={range} onValueChange={setRange} />}
            />

            <ChartContainer className="h-50 w-full" config={chartConfig}>
                <BarChart accessibilityLayer data={months} margin={{ right: 16 }}>
                    <defs>
                        <DottedBackgroundPattern />
                    </defs>
                    <rect x="0" y="0" width="100%" height="85%" fill="url(#default-pattern-dots)" />
                    <CartesianGrid vertical={false} strokeDasharray="5 5" />
                    <XAxis
                        dataKey="month"
                        tickLine={{ stroke: "#222222" }}
                        axisLine={false}
                        tickMargin={8}
                        minTickGap={30}
                        interval="preserveStartEnd"
                        tick={axisTick}
                        tickFormatter={(value) => formatDate(new Date(value), "MMM yy")}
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
                        cursor={false}
                        content={({ active, payload, label }) => {
                            if (!active || !payload?.length) return null;
                            const month: MonthlyDataWithPrediction = payload[0].payload;
                            return (
                                <ChartTooltipBox title={formatDate(new Date(label as string), "MMMM yyyy")}>
                                    <ChartTooltipRow label="Total playtime" value={formatPlaytime(month.total, "hours")} color={chartConfig.total.color} />
                                    <ChartTooltipRow label="Players" value={month.unique_players.toLocaleString()} color="var(--color-violet-400)" />
                                    {month.predicted != null && month.predicted > 0 && (
                                        <ChartTooltipRow label="Predicted" value={formatPlaytime(month.predicted, "hours")} color={chartConfig.predicted.color} />
                                    )}
                                </ChartTooltipBox>
                            );
                        }}
                    />
                    <Bar stackId="a" dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
                    <Bar stackId="a" dataKey="predicted" shape={<CustomHatchedBar />} fill="var(--color-predicted)" />
                </BarChart>
            </ChartContainer>
        </AdminCard>
    );
}

const CustomHatchedBar = (props: any) => {
    const { fill, x, y, width, height } = props;
    const patternId = `hatch-${x}`;

    return (
        <>
            <defs>
                <pattern
                    id={patternId}
                    width="6" height="6"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                >
                    <line x1="0" y1="0" x2="0" y2="6" stroke={fill} strokeWidth="2" strokeOpacity="0.4" />
                </pattern>
            </defs>
            <rect rx={4} x={x} y={y} width={width} height={height} fill={`url(#${patternId})`} />
            <rect rx={4} x={x} y={y} width={width} height={height} fill={fill} fillOpacity={0.05} />
        </>
    );
};

const DottedBackgroundPattern = () => {
    return (
        <pattern
            id="default-pattern-dots"
            x="0"
            y="0"
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
        >
            <circle
                className="dark:text-muted/40 text-muted"
                cx="2"
                cy="2"
                r="1"
                fill="currentColor"
            />
        </pattern>
    );
};
