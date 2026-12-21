import { cn } from "@/lib/utils.ts";
import { MiniChart } from "./mini-chart.tsx";
import { toneText, type Tone } from "./tone.ts";

const chipTint: Record<Tone, string> = {
    green: "bg-green-500/10",
    red: "bg-red-500/10",
    amber: "bg-amber-500/10",
    sky: "bg-sky-500/10",
    violet: "bg-violet-400/10",
    pink: "bg-pink-500/10",
    yellow: "bg-yellow-500/10",
    grey: "bg-muted",
    patron: "bg-patron/10",
    "project-ongoing": "bg-project-ongoing/10",
    "project-completed": "bg-project-completed/10",
    "project-available": "bg-project-available/10",
};

interface StatChipProps {
    tone: Tone;
    label: string;
    value: React.ReactNode;
    /** One line under the value, e.g. "Online now". */
    subtext?: React.ReactNode;
    icon?: React.ReactNode;
    /** A trend drawn behind the chip, oldest first. */
    graph?: number[];
    /** What the trend shows, for screen readers. Defaults to the label. */
    graphLabel?: string;
    className?: string;
    /** Extra content in place of the subtext. */
    children?: React.ReactNode;
}

/**
 * A tinted tile with a caps label, a big number and one line under it, with
 * an optional recharts trend behind it. The home page's server chips are
 * built on it.
 */
function StatChip({ tone, label, value, subtext, icon, graph, graphLabel, className, children }: StatChipProps) {
    return (
        <div
            data-slot="stat-chip"
            data-tone={tone}
            className={cn("relative w-full min-w-0 overflow-hidden rounded-lg", chipTint[tone], className)}
        >
            {graph && graph.length > 1 && (
                <div className={cn("pointer-events-none absolute inset-0 opacity-40", toneText[tone])}>
                    <MiniChart values={graph} label={graphLabel ?? label} />
                </div>
            )}

            <div className="relative z-10 flex h-full flex-col justify-between p-3">
                <div className="mb-1 flex items-center justify-between">
                    <span className={cn("text-[10px] font-bold tracking-widest uppercase opacity-70", toneText[tone])}>
                        {label}
                    </span>
                    {icon && (
                        <span
                            className={cn(
                                // Phosphor icons are dimmed; pixel art (the nug) keeps its own colours.
                                "shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_svg:not([data-slot=nug-icon])]:opacity-60",
                                toneText[tone],
                            )}
                        >
                            {icon}
                        </span>
                    )}
                </div>

                <div className={cn("text-2xl leading-none font-bold tabular-nums", toneText[tone])}>{value}</div>

                {(subtext || children) && (
                    <div className="mt-1 text-[10px] text-muted-foreground">{subtext ?? children}</div>
                )}
            </div>
        </div>
    );
}

export { StatChip };
export type { StatChipProps };
