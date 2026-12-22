import { useEffect, useRef, useState } from "react";
import { ArrowsDownUpIcon, CaretDownIcon, CheckIcon, CircleNotchIcon, FunnelSimpleIcon, MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
import { cn } from "@/lib/utils.ts";

/* ---- Layout ------------------------------------------------------------ */

/**
 * One row for searching and filtering a list: search and filter pills on the
 * left, then `end` (count, sort, Live, Refresh) pushed to the right. Wraps on
 * narrow screens, with the search box taking the first line.
 */
function FilterBar({ end, className, children, ...props }: React.ComponentProps<"div"> & { end?: React.ReactNode }) {
    return (
        <div data-slot="filter-bar" className={cn("flex flex-wrap items-center gap-1.5", className)} {...props}>
            {children}
            {end && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{end}</div>}
        </div>
    );
}

/** True while focus is in a text field, where single-key shortcuts must not fire. */
function typingInField(event: KeyboardEvent): boolean {
    const target = event.target as HTMLElement | null;
    return Boolean(target?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]"));
}

/** Runs `onKey` when `key` is pressed outside a text field, with no modifier keys. */
function useFilterShortcut(key: string, onKey: () => void) {
    const callback = useRef(onKey);
    callback.current = onKey;
    useEffect(() => {
        function handle(event: KeyboardEvent) {
            if (event.key !== key || event.metaKey || event.ctrlKey || event.altKey || typingInField(event)) return;
            event.preventDefault();
            callback.current();
        }
        window.addEventListener("keydown", handle);
        return () => window.removeEventListener("keydown", handle);
    }, [key]);
}

/* ---- Search -------------------------------------------------------------- */

interface FilterSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    /** Spinner in place of the magnifier while results load. */
    loading?: boolean;
    /** Backspace in an empty box: removes the last filter, like a token field. */
    onBackspaceEmpty?: () => void;
    /** A short hint inside the box, e.g. "% wildcard". */
    hint?: React.ReactNode;
    className?: string;
}

/** The bar's search box. / focuses it, Esc clears it. */
function FilterSearch({ value, onChange, placeholder, loading = false, onBackspaceEmpty, hint, className }: FilterSearchProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    useFilterShortcut("/", () => inputRef.current?.focus());

    return (
        <InputGroup data-slot="filter-search" className={cn("h-8 w-full min-w-48 sm:w-64", className)}>
            <InputGroupAddon>
                {loading ? <CircleNotchIcon className="animate-spin" /> : <MagnifyingGlassIcon />}
            </InputGroupAddon>
            <InputGroupInput
                ref={inputRef}
                value={value}
                placeholder={placeholder}
                aria-label={placeholder.replace(/…$/, "")}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Escape" && value) {
                        event.preventDefault();
                        onChange("");
                    }
                    // Not on key repeat: holding Backspace to clear the text mustn't then remove every filter.
                    if (event.key === "Backspace" && !value && !event.repeat) onBackspaceEmpty?.();
                }}
            />
            <InputGroupAddon align="inline-end" className="gap-1">
                {value ? (
                    <button
                        type="button"
                        className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                        aria-label="Clear search"
                        onClick={() => {
                            onChange("");
                            inputRef.current?.focus();
                        }}
                    >
                        <XIcon className="size-3.5" />
                    </button>
                ) : (
                    <>
                        {hint}
                        <Kbd className="hidden sm:inline-flex">/</Kbd>
                    </>
                )}
            </InputGroupAddon>
        </InputGroup>
    );
}

/* ---- Pills --------------------------------------------------------------- */

interface FilterPillProps {
    /** The field, e.g. "Action". */
    label: string;
    icon?: React.ReactNode;
    /** What is chosen, shown after the label. Empty means the filter isn't set. */
    value?: React.ReactNode;
    /** Shown with ×. Without it, a set pill can only be changed, not removed. */
    onClear?: () => void;
    /** The editor in the popover. */
    children: React.ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Width of the popover; editors with inputs need more room. */
    contentClassName?: string;
    /** "plain" for settings that are always set, like sort: no fill, no dashed edge. */
    variant?: "filter" | "plain";
}

/**
 * One filter as a pill that reads like a phrase, "Action · Place, Mine". The
 * pill is the control: click it to change the filter, × to remove it. Unset,
 * it shows only the field in grey, like a seamless select.
 */
function FilterPill({ label, icon, value, onClear, children, open, onOpenChange, contentClassName, variant = "filter" }: FilterPillProps) {
    const set = value !== undefined && value !== null && value !== "";
    const plain = variant === "plain";
    return (
        <Popover open={open} onOpenChange={onOpenChange}>
            <div
                data-slot="filter-pill"
                data-set={set || undefined}
                className={cn(
                    "inline-flex h-8 max-w-full items-center rounded-md border text-sm transition-colors",
                    plain
                        ? "border-transparent hover:bg-muted/40"
                        : set
                          ? "border-transparent bg-secondary"
                          : "border-border border-dashed hover:bg-muted/40",
                )}
            >
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            "flex h-full min-w-0 items-center gap-1.5 rounded-md pr-2 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5 [&_svg]:shrink-0",
                            set && onClear && "pr-1",
                        )}
                    >
                        {icon && <span className="text-muted-foreground">{icon}</span>}
                        <span className="text-muted-foreground">{label}</span>
                        {set && plain ? (
                            <>
                                <span className="min-w-0 truncate text-foreground">{value}</span>
                                <CaretDownIcon className="text-muted-foreground" weight="bold" />
                            </>
                        ) : set ? (
                            <>
                                <span className="text-muted-foreground/60" aria-hidden="true">
                                    ·
                                </span>
                                <span className="min-w-0 truncate font-bold text-foreground">{value}</span>
                            </>
                        ) : (
                            <CaretDownIcon className="text-muted-foreground" weight="bold" />
                        )}
                    </button>
                </PopoverTrigger>
                {set && onClear && (
                    <button
                        type="button"
                        className="mr-1 rounded-sm p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Remove ${label} filter`}
                        onClick={onClear}
                    >
                        <XIcon className="size-3.5" />
                    </button>
                )}
            </div>
            <PopoverContent align="start" className={cn("w-60 p-0", contentClassName)}>
                {children}
            </PopoverContent>
        </Popover>
    );
}

interface FilterOption<T extends string> {
    value: T;
    label: string;
    icon?: React.ReactNode;
    /** Right-aligned, e.g. a count. */
    hint?: React.ReactNode;
}

interface FilterOptionsPillProps<T extends string> extends Omit<FilterPillProps, "value" | "children" | "onClear"> {
    options: FilterOption<T>[];
    selected: T[];
    onSelectedChange: (selected: T[]) => void;
    /** One value at a time instead of several. */
    single?: boolean;
    /** Show a search box in the list; on by default past 7 options. */
    searchable?: boolean;
    /** Always one value (implies `single`): no ×, and picking the chosen one keeps it. */
    required?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

/** A pill for picking from a list: several values by default, with checkmarks. Past two, it shows a count. */
function FilterOptionsPill<T extends string>({
    options,
    selected,
    onSelectedChange,
    single: singleProp = false,
    searchable,
    required = false,
    open,
    onOpenChange,
    ...pill
}: FilterOptionsPillProps<T>) {
    const [innerOpen, setInnerOpen] = useState(false);
    const isOpen = open ?? innerOpen;
    const setOpen = onOpenChange ?? setInnerOpen;
    const single = singleProp || required;
    const chosen = options.filter((option) => selected.includes(option.value));
    const value =
        chosen.length === 0 ? undefined : chosen.length <= 2 ? (
            <span className="inline-flex items-center gap-1.5 [&_svg]:size-3.5">
                {chosen.length === 1 && chosen[0].icon}
                {chosen.map((option) => option.label).join(", ")}
            </span>
        ) : (
            `${chosen.length} selected`
        );

    function toggle(next: T) {
        if (single) {
            onSelectedChange(selected.includes(next) && !required ? [] : [next]);
            setOpen(false);
            return;
        }
        onSelectedChange(selected.includes(next) ? selected.filter((item) => item !== next) : [...selected, next]);
    }

    return (
        <FilterPill {...pill} value={value} onClear={required ? undefined : () => onSelectedChange([])} open={isOpen} onOpenChange={setOpen}>
            <Command>
                {(searchable ?? options.length > 7) && <CommandInput placeholder={`Find ${pill.label.toLowerCase()}…`} />}
                <CommandList>
                    <CommandEmpty>Nothing found.</CommandEmpty>
                    <CommandGroup>
                        {options.map((option) => {
                            const on = selected.includes(option.value);
                            return (
                                <CommandItem
                                    key={option.value}
                                    // The value keeps two options with the same label apart; the label keeps them searchable.
                                    value={`${option.label} ${option.value}`}
                                    onSelect={() => toggle(option.value)}
                                    className="gap-2"
                                >
                                    <span
                                        className={cn(
                                            "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                                            on ? "border-foreground bg-foreground text-background" : "border-muted-foreground/40",
                                            single && "rounded-full",
                                        )}
                                        aria-hidden="true"
                                    >
                                        {on && <CheckIcon className="size-3" weight="bold" />}
                                    </span>
                                    {option.icon && <span className="flex text-muted-foreground [&_svg]:size-3.5">{option.icon}</span>}
                                    <span className="flex-1">{option.label}</span>
                                    {option.hint !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{option.hint}</span>}
                                </CommandItem>
                            );
                        })}
                    </CommandGroup>
                </CommandList>
            </Command>
            {selected.length > 0 && !single && (
                <div className="flex justify-between border-t p-1">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onSelectedChange([])}>
                        Clear
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setOpen(false)}>
                        Done
                    </Button>
                </div>
            )}
        </FilterPill>
    );
}

interface SortPillProps<T extends string> {
    options: FilterOption<T>[];
    value: T;
    onChange: (value: T) => void;
}

/** The list's order, in the bar's `end`: "Sort Newest ▾", never empty, never filled. */
function SortPill<T extends string>({ options, value, onChange }: SortPillProps<T>) {
    return (
        <FilterOptionsPill
            label="Sort"
            icon={<ArrowsDownUpIcon />}
            variant="plain"
            required
            options={options}
            selected={[value]}
            onSelectedChange={(next) => next[0] && onChange(next[0])}
            contentClassName="w-52"
        />
    );
}

/** "N results" or "N of M", for the bar's `end`. */
function FilterCount({ shown, total, noun = "results" }: { shown?: number; total: number; noun?: string }) {
    return (
        <span className="text-xs whitespace-nowrap text-muted-foreground">
            <span className="font-bold text-foreground tabular-nums">{(shown ?? total).toLocaleString()}</span>
            {shown !== undefined && shown !== total ? ` of ${total.toLocaleString()}` : ""} {noun}
        </span>
    );
}

/* ---- Adding filters ---------------------------------------------------- */

interface AddableFilter {
    key: string;
    label: string;
    icon?: React.ReactNode;
    description?: string;
}

/**
 * "+ Filter": the fields that aren't on the bar yet. F opens it. Picking one
 * calls `onAdd`, which should put its pill on the bar and open its editor.
 */
function AddFilterButton({ filters, onAdd }: { filters: AddableFilter[]; onAdd: (key: string) => void }) {
    const [open, setOpen] = useState(false);
    useFilterShortcut("f", () => filters.length > 0 && setOpen(true));
    if (filters.length === 0) return null;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 font-normal text-muted-foreground" data-slot="add-filter">
                            <PlusIcon />
                            Filter
                        </Button>
                    </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>
                    Add a filter <Kbd className="ml-1">F</Kbd>
                </TooltipContent>
            </Tooltip>
            {/* No focus return on close: the pill that onAdd opens would take it as a click outside and close. */}
            <PopoverContent align="start" className="w-64 p-0" onCloseAutoFocus={(event) => event.preventDefault()}>
                <Command>
                    <CommandInput placeholder="Filter by…" />
                    <CommandList>
                        <CommandEmpty>No other filters.</CommandEmpty>
                        <CommandGroup>
                            {filters.map((filter) => (
                                <CommandItem
                                    key={filter.key}
                                    value={filter.label}
                                    onSelect={() => {
                                        setOpen(false);
                                        onAdd(filter.key);
                                    }}
                                    className="items-start gap-2"
                                >
                                    <span className="mt-0.5 flex text-muted-foreground [&_svg]:size-4">{filter.icon ?? <FunnelSimpleIcon />}</span>
                                    <span className="flex flex-col">
                                        <span>{filter.label}</span>
                                        {filter.description && <span className="text-xs text-muted-foreground">{filter.description}</span>}
                                    </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

/** Shown only when something is filtered. */
function ClearFiltersButton({ onClear }: { onClear: () => void }) {
    return (
        <Button variant="ghost" size="sm" className="h-8 font-normal text-muted-foreground" onClick={onClear}>
            Clear all
        </Button>
    );
}

/**
 * A small funnel that appears when its row is hovered, to filter the list by
 * the value next to it. Put it inside an element with `group/row`.
 */
function FilterThisButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    aria-label={label}
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        onClick();
                    }}
                    className={cn(
                        "shrink-0 rounded-sm p-1 text-muted-foreground opacity-0 transition-opacity outline-none group-hover/row:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5",
                        className,
                    )}
                >
                    <FunnelSimpleIcon />
                </button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

export { AddFilterButton, ClearFiltersButton, FilterBar, FilterCount, FilterOptionsPill, FilterPill, FilterSearch, FilterThisButton, SortPill };
export type { AddableFilter, FilterOption };
