import { cn } from "@/lib/utils.ts";

interface SparklineProps extends Omit<React.ComponentProps<"svg">, "values"> {
    values: number[];
    /** Accessible description of the trend, e.g. "Accepts over the last 30 days". */
    label: string;
}

/** A tiny trend line drawn in `currentColor`. Flat data draws a flat line. */
function Sparkline({ values, label, className, ...props }: SparklineProps) {
    const width = 72;
    const height = 28;
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;

    const points = values
        .map((value, index) => {
            const x = values.length > 1 ? (index / (values.length - 1)) * (width - 2) + 1 : width / 2;
            const y = height - 3 - ((value - min) / range) * (height - 6);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    return (
        <svg
            data-slot="sparkline"
            role="img"
            aria-label={label}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            className={cn("shrink-0 overflow-visible", className)}
            {...props}
        >
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    );
}

export { Sparkline };
