import { CaretDownIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { cn } from "@/lib/utils.ts";

interface FilterOption<T extends string> {
    value: T;
    label: string;
    /** Shown before the label, in the menu and on the button. */
    icon?: React.ReactNode;
    /** Shown on the right of the menu item, e.g. a count. */
    hint?: React.ReactNode;
}

interface FilterMenuProps<T extends string> {
    /** What the filter is, e.g. "Type". Shown on the button before the current choice. */
    label: string;
    value: T;
    options: FilterOption<T>[];
    onChange: (value: T) => void;
    /** Extra content on the button after the choice, e.g. a warning count. */
    badge?: React.ReactNode;
    className?: string;
}

/** A compact "Type: All ▾" button that opens a list of choices. */
function FilterMenu<T extends string>({ label, value, options, onChange, badge, className }: FilterMenuProps<T>) {
    const current = options.find((option) => option.value === value);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-slot="filter-menu" className={cn("gap-1.5 font-normal", className)}>
                    <span className="text-muted-foreground">{label}:</span>
                    {current?.icon}
                    <span className="font-bold">{current?.label ?? value}</span>
                    {badge}
                    <CaretDownIcon className="size-3 text-muted-foreground" weight="bold" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-44">
                <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
                    {options.map((option) => (
                        <DropdownMenuRadioItem key={option.value} value={option.value} className="justify-between gap-6">
                            <span className="flex items-center gap-2">
                                {option.icon}
                                {option.label}
                            </span>
                            {option.hint !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{option.hint}</span>}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export { FilterMenu };
export type { FilterOption };
