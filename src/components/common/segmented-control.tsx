import { cn } from "@/lib/utils.ts";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";

interface SegmentedOption<T extends string> {
    value: T;
    label: React.ReactNode;
    /** Shown after the label, e.g. a count. */
    suffix?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
    /** Accessible name for the group, e.g. "Status". */
    label: string;
    value: T;
    options: SegmentedOption<T>[];
    onChange: (value: T) => void;
    className?: string;
}

/**
 * Pill tabs: a single-choice shadcn ToggleGroup on a muted track, for filters,
 * ranges and sorting inside a card. One option is always selected.
 */
function SegmentedControl<T extends string>({ label, value, options, onChange, className }: SegmentedControlProps<T>) {
    return (
        <ToggleGroup
            type="single"
            aria-label={label}
            value={value}
            // A single ToggleGroup lets you unselect; pill tabs always keep one.
            onValueChange={(next) => next && onChange(next as T)}
            spacing={0.5}
            data-slot="segmented-control"
            // Scrolls sideways when the options don't fit, e.g. on a phone, instead of wrapping onto a second row.
            className={cn("max-w-full overflow-x-auto rounded-lg bg-muted p-[3px] [scrollbar-width:none]", className)}
        >
            {options.map((option) => (
                <ToggleGroupItem
                    key={option.value}
                    value={option.value}
                    data-slot="segmented-control-item"
                    className={cn(
                        "h-[26px] shrink-0 rounded-md px-2.5 text-[13px] font-normal whitespace-nowrap text-muted-foreground ring-offset-0",
                        "hover:bg-transparent hover:text-foreground focus-visible:ring-2 focus-visible:ring-offset-0",
                        "data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:ring-1 data-[state=on]:ring-foreground/5",
                    )}
                >
                    {option.label}
                    {option.suffix !== undefined && (
                        <span className="ml-1 font-light tabular-nums opacity-70">{option.suffix}</span>
                    )}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}

export { SegmentedControl };
export type { SegmentedOption };
