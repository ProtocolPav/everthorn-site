import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatDate, startOfDay, startOfMonth, subDays, subMonths } from "date-fns";

import type { PlaytimeSummary } from "@/api/nexuscore/model";
import { formatPlaytime } from "@/lib/format.ts";
import { comparePeriods } from "@/components/features/playtime/lib/playtime.ts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { ChartTooltipBox, ChartTooltipRow, TrendWithTooltip, axisTick, useHoursAxisWidth } from "./chart-parts.tsx";

const chartConfig = {
    daily: { label: "Playtime", color: "var(--chart-1)" },
    monthly: { label: "Playtime", color: "var(--chart-2)" },
} satisfies ChartConfig;

interface Point {
    date: string;
    total: number;
}

/**
 * The API lists only days and months with playtime, up to 7 and 12. Filling
 * the gaps with zeros keeps the axis even.
 */
function fillDays(summary: PlaytimeSummary | undefined, now: Date): Point[] {
    const byDay = new Map((summary?.daily ?? []).map((entry) => [entry.day.slice(0, 10), entry.playtime]));
    return Array.from({ length: 7 }, (_, index) => {
        const date = formatDate(subDays(startOfDay(now), 6 - index), "yyyy-MM-dd");
        return { date, total: byDay.get(date) ?? 0 };
    });
}

function fillMonths(summary: PlaytimeSummary | undefined, now: Date): Point[] {
    const byMonth = new Map((summary?.monthly ?? []).map((entry) => [entry.month.slice(0, 7), entry.playtime]));
    return Array.from({ length: 12 }, (_, index) => {
        const month = subMonths(startOfMonth(now), 11 - index);
        return { date: formatDate(month, "yyyy-MM-dd"), total: byMonth.get(formatDate(month, "yyyy-MM")) ?? 0 };
    });
}

const sum = (points: Point[]) => points.reduce((total, point) => total + point.total, 0);

/** One player's last 7 days. */
export function PlayerDailyChart({ summary, className }: { summary?: PlaytimeSummary; className?: string }) {
    const days = useMemo(() => fillDays(summary, new Date()), [summary]);
    const axisWidth = useHoursAxisWidth(days.map((day) => day.total));

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Daily Playtime" description={`Last 7 days · ${formatPlaytime(sum(days), "hours")}`} />
            <ChartContainer className="h-50 w-full" config={chartConfig}>
                <AreaChart accessibilityLayer data={days}>
                    <defs>
                        <linearGradient id="gradient-player-daily" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-daily)" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="var(--color-daily)" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="5 5" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tick={axisTick} tickFormatter={(value) => formatDate(new Date(value), "MMM d")} />
                    <YAxis orientation="right" axisLine={false} tickLine={false} width={axisWidth} tickCount={4} tick={axisTick} tickFormatter={(value) => formatPlaytime(value, "hours")} />
                    <ChartTooltip
                        cursor={{ fill: "var(--muted)", opacity: 0.7 }}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const point: Point = payload[0].payload;
                            return (
                                <ChartTooltipBox title={formatDate(new Date(point.date), "EEE, MMM d")}>
                                    <ChartTooltipRow label="Playtime" value={formatPlaytime(point.total)} color={chartConfig.daily.color} />
                                </ChartTooltipBox>
                            );
                        }}
                    />
                    <Area dataKey="total" type="monotone" fill="url(#gradient-player-daily)" stroke="var(--color-daily)" strokeWidth={0.8} dot={false} activeDot={{ r: 3, strokeWidth: 0 }} />
                </AreaChart>
            </ChartContainer>
        </AdminCard>
    );
}

/** One player's last 12 months, with this quarter against the last on the trend tag. */
export function PlayerMonthlyChart({ summary, className }: { summary?: PlaytimeSummary; className?: string }) {
    const months = useMemo(() => fillMonths(summary, new Date()), [summary]);
    const trend = useMemo(() => comparePeriods([...months].reverse(), 3), [months]);
    const axisWidth = useHoursAxisWidth(months.map((month) => month.total));

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title={
                    <>
                        Monthly Playtime
                        {trend && <TrendWithTooltip trend={trend} period="3mo" per="month" versus="the 3 months before" />}
                    </>
                }
                description={`Last 12 months · ${formatPlaytime(sum(months), "hours")}`}
            />
            <ChartContainer className="h-50 w-full" config={chartConfig}>
                <BarChart accessibilityLayer data={months}>
                    <CartesianGrid vertical={false} strokeDasharray="5 5" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tick={axisTick} tickFormatter={(value) => formatDate(new Date(value), "MMM")} />
                    <YAxis orientation="right" axisLine={false} tickLine={false} width={axisWidth} tickCount={4} tick={axisTick} tickFormatter={(value) => formatPlaytime(value, "hours")} />
                    <ChartTooltip
                        cursor={false}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const point: Point = payload[0].payload;
                            return (
                                <ChartTooltipBox title={formatDate(new Date(point.date), "MMMM yyyy")}>
                                    <ChartTooltipRow label="Playtime" value={formatPlaytime(point.total, "hours")} color={chartConfig.monthly.color} />
                                </ChartTooltipBox>
                            );
                        }}
                    />
                    <Bar dataKey="total" fill="var(--color-monthly)" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ChartContainer>
        </AdminCard>
    );
}
