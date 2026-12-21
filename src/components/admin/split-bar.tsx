import { cn } from "@/lib/utils.ts";
import { toneFill, type Tone } from "./tone.ts";

interface SplitBarPart {
    value: number;
    tone: Tone;
    /** Shown on hover with the count, e.g. "Finished". */
    label?: string;
}

interface SplitBarProps extends Omit<React.ComponentProps<"span">, "children"> {
    parts: SplitBarPart[];
    /** What the bar is about, for screen readers, e.g. "16 players". */
    label?: string;
}

/**
 * How one group splits up, as one bar cut into coloured parts, e.g. the
 * players on a quest by status or projects by status. Empty parts are left
 * out; with nothing at all the bar is the empty track.
 */
function SplitBar({ parts, label, className, ...props }: SplitBarProps) {
    const shown = parts.filter((part) => part.value > 0);
    const total = shown.reduce((sum, part) => sum + part.value, 0);
    const described = shown.map((part) => `${part.value.toLocaleString()} ${part.label ?? ""}`.trim()).join(", ");

    return (
        <span
            data-slot="split-bar"
            role="img"
            aria-label={label ? `${label}: ${described || "none"}` : described || "None"}
            className={cn("flex h-1.5 w-full items-center gap-0.5 overflow-hidden rounded-full bg-track", className)}
            {...props}
        >
            {shown.map((part, index) => (
                <span
                    key={index}
                    title={part.label ? `${part.value.toLocaleString()} ${part.label.toLowerCase()}` : undefined}
                    className={cn("h-full min-w-1 first:rounded-l-full last:rounded-r-full", toneFill[part.tone])}
                    style={{ flexGrow: part.value / total, flexBasis: 0 }}
                />
            ))}
        </span>
    );
}

export { SplitBar };
export type { SplitBarPart, SplitBarProps };
