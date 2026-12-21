import { Area, AreaChart, Line, LineChart } from "recharts";

import { cn } from "@/lib/utils.ts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart.tsx";

interface MiniChartProps {
    values: number[];
    /** What the trend shows, e.g. "Playtime this month". Used as the chart's label. */
    label: string;
    /** A filled area (behind stat chips) or a plain line (info tabs, small trends). */
    variant?: "area" | "line";
    /** Sets the size and the colour: the chart draws in `currentColor`. */
    className?: string;
}

/**
 * A small recharts trend with no axes, grid or tooltip, drawn in the text
 * colour of its container. The same chart library as the home page charts.
 */
function MiniChart({ values, label, variant = "area", className }: MiniChartProps) {
    const data = values.map((value) => ({ value }));
    const config = { value: { label } } satisfies ChartConfig;
    const margin = { top: 2, right: 0, bottom: 0, left: 0 };

    return (
        <ChartContainer
            config={config}
            role="img"
            aria-label={label}
            className={cn("aspect-auto h-full w-full", className)}
        >
            {variant === "area" ? (
                <AreaChart data={data} margin={margin}>
                    <Area
                        dataKey="value"
                        type="natural"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        fill="currentColor"
                        fillOpacity={0.35}
                        isAnimationActive={false}
                    />
                </AreaChart>
            ) : (
                <LineChart data={data} margin={margin}>
                    <Line
                        dataKey="value"
                        type="natural"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            )}
        </ChartContainer>
    );
}

export { MiniChart };
export type { MiniChartProps };
