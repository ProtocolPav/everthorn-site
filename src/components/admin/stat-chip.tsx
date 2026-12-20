import { cn } from "@/lib/utils.ts";
import { Sparkline } from "@/components/common/sparkline.tsx";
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
};

interface StatChipProps extends React.ComponentProps<"div"> {
    tone: Tone;
    label: string;
    value: React.ReactNode;
    /** One line under the value, e.g. "Members" or "This week". */
    sub?: React.ReactNode;
    icon?: React.ReactNode;
    /** A trend line drawn behind the number. */
    spark?: number[];
    /** Accessible description of the trend line. */
    sparkLabel?: string;
}

/** A tinted tile with a caps label, a big number and one line under it. */
function StatChip({ tone, label, value, sub, icon, spark, sparkLabel, className, ...props }: StatChipProps) {
    return (
        <div
            data-slot="stat-chip"
            className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-lg p-3", chipTint[tone], className)}
            {...props}
        >
            {spark && spark.length > 1 && (
                <Sparkline
                    values={spark}
                    label={sparkLabel ?? `${label} trend`}
                    stretch
                    area
                    className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-3/5 w-full opacity-60", toneText[tone])}
                />
            )}
            <div className={cn("relative flex items-start justify-between gap-2", toneText[tone])}>
                <span className="text-[10px] leading-4 font-bold tracking-[0.1em] uppercase">{label}</span>
                {icon && <span data-slot="stat-chip-icon" className="[&_svg]:size-4">{icon}</span>}
            </div>
            <p className={cn("relative text-2xl leading-8 font-bold tabular-nums", toneText[tone])}>{value}</p>
            {sub && <p className="relative truncate text-xs font-light text-muted-foreground">{sub}</p>}
        </div>
    );
}

export { StatChip };
export type { StatChipProps };
