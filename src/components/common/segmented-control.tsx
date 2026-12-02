import { cn } from "@/lib/utils.ts";

interface SegmentedOption<T extends string> {
    value: T;
    label: React.ReactNode;
    /** Shown after the label, e.g. a count. */
    suffix?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> extends Omit<React.ComponentProps<"div">, "onChange"> {
    /** Accessible name for the group, e.g. "Status". */
    label: string;
    value: T;
    options: SegmentedOption<T>[];
    onChange: (value: T) => void;
}

/** A row of mutually exclusive pills on a muted track, used for filters and sorting. */
function SegmentedControl<T extends string>({ label, value, options, onChange, className, ...props }: SegmentedControlProps<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            data-slot="segmented-control"
            className={cn("inline-flex flex-wrap gap-0.5 rounded-lg bg-muted p-[3px]", className)}
            {...props}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-slot="segmented-control-item"
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "h-[26px] rounded-md px-2.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                            selected && "bg-background font-semibold text-foreground shadow-sm",
                        )}
                    >
                        {option.label}
                        {option.suffix !== undefined && <> {option.suffix}</>}
                    </button>
                );
            })}
        </div>
    );
}

export { SegmentedControl };
export type { SegmentedOption };
