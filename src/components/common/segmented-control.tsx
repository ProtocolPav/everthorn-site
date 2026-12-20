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

/** Pill tabs: mutually exclusive pills on a muted track, for filters, ranges and sorting inside a card. */
function SegmentedControl<T extends string>({ label, value, options, onChange, className, ...props }: SegmentedControlProps<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            data-slot="segmented-control"
            // Scrolls sideways when the options don't fit, e.g. on a phone, instead of wrapping onto a second row.
            className={cn("inline-flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-[3px] [scrollbar-width:none]", className)}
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
                            "h-[26px] shrink-0 whitespace-nowrap rounded-md px-2.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                            selected && "bg-background text-foreground ring-1 ring-foreground/5",
                        )}
                    >
                        {option.label}
                        {option.suffix !== undefined && (
                            <span className={cn("ml-1 font-light tabular-nums", selected ? "text-muted-foreground" : "opacity-70")}>
                                {option.suffix}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export { SegmentedControl };
export type { SegmentedOption };
