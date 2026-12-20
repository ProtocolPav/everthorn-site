import { useId } from "react";

import { cn } from "@/lib/utils.ts";

interface SparklineProps extends Omit<React.ComponentProps<"svg">, "values"> {
    values: number[];
    /** Accessible description of the trend, e.g. "Accepts over the last 30 days". */
    label: string;
    /** Fill the parent's width and height instead of the fixed 72×28. */
    stretch?: boolean;
    /** Fade an area under the line. */
    area?: boolean;
}

const WIDTH = 72;
const HEIGHT = 28;

/** A tiny trend line drawn in `currentColor`. Flat data draws a flat line. */
function Sparkline({ values, label, stretch = false, area = false, className, ...props }: SparklineProps) {
    const gradientId = useId();
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;

    const coords = values.map((value, index) => {
        const x = values.length > 1 ? (index / (values.length - 1)) * (WIDTH - 2) + 1 : WIDTH / 2;
        const y = HEIGHT - 3 - ((value - min) / range) * (HEIGHT - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const points = coords.join(" ");

    return (
        <svg
            data-slot="sparkline"
            role="img"
            aria-label={label}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            width={stretch ? undefined : WIDTH}
            height={stretch ? undefined : HEIGHT}
            preserveAspectRatio={stretch ? "none" : undefined}
            className={cn("shrink-0 overflow-visible", className)}
            {...props}
        >
            {area && values.length > 1 && (
                <>
                    <defs>
                        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="currentColor" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <polygon points={`1,${HEIGHT} ${points} ${WIDTH - 1},${HEIGHT}`} fill={`url(#${gradientId})`} />
                </>
            )}
            <polyline
                points={points}
                fill="none"
                stroke="currentColor"
                strokeWidth={stretch ? 1.5 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect={stretch ? "non-scaling-stroke" : undefined}
            />
        </svg>
    );
}

export { Sparkline };
