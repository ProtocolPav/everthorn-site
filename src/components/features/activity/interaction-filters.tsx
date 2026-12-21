import { format } from "date-fns";
import { CalendarBlankIcon, FunnelSimpleIcon, MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";

import type { UserOut } from "@/api/nexuscore/model";
import { Button } from "@/components/ui/button.tsx";
import { Calendar } from "@/components/ui/calendar.tsx";
import { Input } from "@/components/ui/input.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { FilterMenu } from "@/components/common/filter-menu.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { type AdminPlayer } from "@/components/admin/player-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { INTERACTION_ACTIONS } from "@/components/features/activity/interaction-row.tsx";
import {
    EMPTY_INTERACTION_FILTERS,
    countMoreFilters,
    parseCorner,
    type InteractionFilters,
    type InteractionType,
} from "@/lib/interaction-filters.ts";
import { cn } from "@/lib/utils.ts";

const DIMENSIONS = [
    { value: "minecraft:overworld", label: "Overworld" },
    { value: "minecraft:nether", label: "Nether" },
    { value: "minecraft:the_end", label: "The End" },
];

type Change = (updates: Partial<InteractionFilters>) => void;

interface InteractionToolbarProps {
    filters: InteractionFilters;
    onChange: Change;
    moreOpen: boolean;
    onMoreOpenChange: (open: boolean) => void;
    /** On the right: the count, live toggle and refresh. */
    children?: React.ReactNode;
}

/** Search, action and dimension, and the button that opens the rest. */
function InteractionToolbar({ filters, onChange, moreOpen, onMoreOpenChange, children }: InteractionToolbarProps) {
    const more = countMoreFilters(filters);
    return (
        <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="h-8 w-full sm:w-80">
                <InputGroupAddon>
                    <MagnifyingGlassIcon />
                </InputGroupAddon>
                <InputGroupInput
                    value={filters.search}
                    onChange={(event) => onChange({ search: event.target.value })}
                    placeholder="Search blocks, mobs or events…"
                    aria-label="Search blocks, mobs or events"
                />
                <InputGroupAddon align="inline-end">
                    <span className="rounded-sm bg-muted px-1 font-mono text-[11px] text-muted-foreground" title="% matches anything, e.g. %planks">
                        % wildcard
                    </span>
                </InputGroupAddon>
            </InputGroup>
            <FilterMenu
                label="Action"
                value={filters.types[0] ?? "all"}
                onChange={(value) => onChange({ types: value === "all" ? [] : [value as InteractionType] })}
                options={[
                    { value: "all", label: "All" },
                    ...(Object.entries(INTERACTION_ACTIONS) as [InteractionType, (typeof INTERACTION_ACTIONS)[InteractionType]][]).map(
                        ([value, action]) => ({ value, label: action.label, icon: <span className="[&_svg]:size-3.5">{action.icon}</span> }),
                    ),
                ]}
            />
            <FilterMenu
                label="Dimension"
                value={filters.dimensions[0] ?? "all"}
                onChange={(value) => onChange({ dimensions: value === "all" ? [] : [value] })}
                options={[
                    { value: "all", label: "All" },
                    ...DIMENSIONS.map((dimension) => ({ ...dimension, icon: <DimensionIcon dimension={dimension.value} /> })),
                ]}
            />
            <Button
                variant={moreOpen ? "secondary" : "outline"}
                size="sm"
                className="font-normal"
                aria-expanded={moreOpen}
                onClick={() => onMoreOpenChange(!moreOpen)}
            >
                <FunnelSimpleIcon />
                More filters
                {more > 0 && <span className="rounded-sm bg-foreground px-1 text-[11px] font-bold text-background tabular-nums">{more}</span>}
            </Button>
            <div className="ml-auto flex items-center gap-2">{children}</div>
        </div>
    );
}

function CornerInputs({ label, value, onChange }: { label: string; value: [string, string, string]; onChange: (value: [string, string, string]) => void }) {
    return (
        <fieldset className="flex min-w-0 flex-col gap-1.5">
            <legend className="mb-1.5 text-xs text-muted-foreground">{label}</legend>
            <div className="grid grid-cols-3 gap-1.5">
                {(["X", "Y", "Z"] as const).map((axis, index) => (
                    <InputGroup key={axis} className="h-8">
                        <InputGroupAddon className="font-mono text-[11px]">{axis}</InputGroupAddon>
                        <InputGroupInput
                            inputMode="numeric"
                            value={value[index]}
                            aria-label={`${label} ${axis}`}
                            className="font-mono tabular-nums"
                            onChange={(event) => {
                                const next = [...value] as [string, string, string];
                                next[index] = event.target.value.replace(/[^\d-]/g, "");
                                onChange(next);
                            }}
                        />
                    </InputGroup>
                ))}
            </div>
        </fieldset>
    );
}

/** A date with a time, as an ISO string. New dates start at `defaultTime`. */
function DateTimeInput({
    label,
    value,
    onChange,
    defaultTime,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    defaultTime: [number, number];
}) {
    const date = value ? new Date(value) : undefined;
    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-full justify-start font-normal">
                        <CalendarBlankIcon />
                        {date ? format(date, "MMM d, HH:mm") : <span className="text-muted-foreground">Any time</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={(day) => {
                            if (!day) return onChange("");
                            const next = new Date(day);
                            if (date) next.setHours(date.getHours(), date.getMinutes(), 0, 0);
                            else next.setHours(defaultTime[0], defaultTime[1], 0, 0);
                            onChange(next.toISOString());
                        }}
                    />
                    <div className="flex items-center gap-2 border-t p-3">
                        <Input
                            type="time"
                            className="h-8"
                            aria-label={`${label} time`}
                            disabled={!date}
                            value={date ? format(date, "HH:mm") : ""}
                            onChange={(event) => {
                                if (!date || !event.target.value) return;
                                const [hours, minutes] = event.target.value.split(":").map(Number);
                                const next = new Date(date);
                                next.setHours(hours, minutes, 0, 0);
                                onChange(next.toISOString());
                            }}
                        />
                        {date && (
                            <Button variant="ghost" size="sm" onClick={() => onChange("")}>
                                Clear
                            </Button>
                        )}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}

interface MoreFiltersProps {
    filters: InteractionFilters;
    onChange: Change;
    playerOf: (thornyId: number) => AdminPlayer | undefined;
}

/** Players, an area between two corners, and a time window. */
function MoreFilters({ filters, onChange, playerOf }: MoreFiltersProps) {
    function addPlayer(user: UserOut) {
        if (!filters.thornyIds.includes(user.thorny_id)) onChange({ thornyIds: [...filters.thornyIds, user.thorny_id] });
    }

    return (
        <div data-slot="more-filters" className="grid gap-4 rounded-xl bg-row p-3 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Players</span>
                <div className="flex min-h-8 flex-wrap items-center gap-1.5">
                    {filters.thornyIds.map((thornyId) => {
                        const player = playerOf(thornyId);
                        return (
                            <span key={thornyId} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-muted pr-1 pl-1 text-xs">
                                <PlayerHead xuid={player?.xuid} name={player?.name ?? ""} size={24} patron={player?.patron} />
                                {player?.name ?? `#${thornyId}`}
                                <button
                                    type="button"
                                    className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                                    aria-label={`Remove ${player?.name ?? thornyId}`}
                                    onClick={() => onChange({ thornyIds: filters.thornyIds.filter((id) => id !== thornyId) })}
                                >
                                    <XIcon className="size-3" />
                                </button>
                            </span>
                        );
                    })}
                    <PlayerPicker onSelect={addPlayer} align="start" placeholder="Name, gamertag or ThornyID…">
                        <Button variant="outline" size="sm" className="h-7 font-normal">
                            <PlusIcon />
                            Add player
                        </Button>
                    </PlayerPicker>
                </div>
            </div>

            <div className="grid min-w-0 gap-3 @2xl:grid-cols-2">
                <CornerInputs label="From" value={filters.from} onChange={(from) => onChange({ from })} />
                <CornerInputs label="To" value={filters.to} onChange={(to) => onChange({ to })} />
            </div>

            <div className="grid min-w-0 grid-cols-2 gap-3">
                <DateTimeInput label="After" value={filters.after} onChange={(after) => onChange({ after })} defaultTime={[0, 0]} />
                <DateTimeInput label="Before" value={filters.before} onChange={(before) => onChange({ before })} defaultTime={[23, 59]} />
            </div>
            <p className="self-end text-xs text-muted-foreground">
                The area is everything between the two corners. If nothing shows, try swapping the Z values.
            </p>
        </div>
    );
}

function Chip({ label, value, onRemove }: { label: string; value: React.ReactNode; onRemove: () => void }) {
    return (
        <Tag className="h-6 gap-1.5 pr-1">
            <span className="text-muted-foreground">{label}</span>
            <span className="text-foreground">{value}</span>
            <button type="button" className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground" aria-label={`Remove ${label}`} onClick={onRemove}>
                <XIcon className="size-3" />
            </button>
        </Tag>
    );
}

/** Every filter that's set, each removable, and Clear all. */
function ActiveFilters({ filters, onChange, playerOf }: MoreFiltersProps) {
    const chips: React.ReactNode[] = [];
    const search = filters.search.trim();
    const from = parseCorner(filters.from);
    const to = parseCorner(filters.to);
    const timeLabel = (value: string) => format(new Date(value), "MMM d, HH:mm");

    if (filters.types.length > 0)
        chips.push(<Chip key="action" label="Action" value={filters.types.map((type) => INTERACTION_ACTIONS[type].label).join(", ")} onRemove={() => onChange({ types: [] })} />);
    if (filters.dimensions.length > 0)
        chips.push(
            <Chip
                key="dimension"
                label="Dimension"
                value={DIMENSIONS.filter((dimension) => filters.dimensions.includes(dimension.value)).map((dimension) => dimension.label).join(", ")}
                onRemove={() => onChange({ dimensions: [] })}
            />,
        );
    if (filters.thornyIds.length > 0)
        chips.push(
            <Chip
                key="players"
                label="Players"
                value={filters.thornyIds.map((id) => playerOf(id)?.name ?? `#${id}`).join(", ")}
                onRemove={() => onChange({ thornyIds: [] })}
            />,
        );
    if (from && to)
        chips.push(
            <Chip
                key="area"
                label="Area"
                value={<span className="font-mono">{`${from.join(", ")} → ${to.join(", ")}`}</span>}
                onRemove={() => onChange({ from: EMPTY_INTERACTION_FILTERS.from, to: EMPTY_INTERACTION_FILTERS.to })}
            />,
        );
    if (filters.after || filters.before)
        chips.push(
            <Chip
                key="time"
                label="Time"
                value={`${filters.after ? timeLabel(filters.after) : "Any"} – ${filters.before ? timeLabel(filters.before) : "now"}`}
                onRemove={() => onChange({ after: "", before: "" })}
            />,
        );
    if (search) chips.push(<Chip key="search" label="Search" value={<span className="font-mono">{search}</span>} onRemove={() => onChange({ search: "" })} />);

    if (chips.length === 0) return null;
    return (
        <div data-slot="active-filters" className={cn("flex flex-wrap items-center gap-1.5 px-1")}>
            <span className="text-xs text-muted-foreground">
                {chips.length} {chips.length === 1 ? "filter" : "filters"}
            </span>
            {chips}
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => onChange(EMPTY_INTERACTION_FILTERS)}>
                Clear all
            </Button>
        </div>
    );
}

export { ActiveFilters, InteractionToolbar, MoreFilters };
