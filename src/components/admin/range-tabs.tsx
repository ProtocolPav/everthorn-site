import { cn } from "@/lib/utils.ts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { ComingSoonTooltip } from "./coming-soon.tsx";

interface RangeOption<T extends string> {
    value: T;
    /** Short, e.g. "7D" or "12M". */
    label: string;
    /** Shown but not choosable yet: the API doesn't return that much history. */
    comingSoon?: boolean;
}

interface RangeTabsProps<T extends string> extends Omit<React.ComponentProps<typeof Tabs>, "value" | "onValueChange" | "defaultValue"> {
    options: RangeOption<T>[];
    value: T;
    onValueChange: (value: T) => void;
    /** Read out by screen readers, e.g. "Daily playtime range". */
    label: string;
}

/**
 * How far back a chart looks, as shadcn pill tabs in a card header. Ranges the
 * API can't serve yet stay visible, greyed out, with a "Coming soon" tooltip.
 */
function RangeTabs<T extends string>({ options, value, onValueChange, label, className, ...props }: RangeTabsProps<T>) {
    return (
        <Tabs value={value} onValueChange={(next) => onValueChange(next as T)} className={cn("gap-0", className)} {...props}>
            <TabsList aria-label={label} className="h-7">
                {options.map((option) =>
                    option.comingSoon ? (
                        <ComingSoonTooltip key={option.value}>
                            <TabsTrigger value={option.value} disabled className="h-6 px-2 text-xs">
                                {option.label}
                            </TabsTrigger>
                        </ComingSoonTooltip>
                    ) : (
                        <TabsTrigger key={option.value} value={option.value} className="h-6 px-2 text-xs">
                            {option.label}
                        </TabsTrigger>
                    ),
                )}
            </TabsList>
        </Tabs>
    );
}

export { RangeTabs };
export type { RangeOption, RangeTabsProps };
