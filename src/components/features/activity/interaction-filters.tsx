import { useState } from "react";
import { format } from "date-fns";
import { CalendarBlankIcon, ClockIcon, CubeIcon, GlobeHemisphereWestIcon, HandIcon, MapTrifoldIcon, UsersIcon, XIcon } from "@phosphor-icons/react";

import type { UserOut } from "@/api/nexuscore/model";
import { Button } from "@/components/ui/button.tsx";
import { Calendar } from "@/components/ui/calendar.tsx";
import { Input } from "@/components/ui/input.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import {
    AddFilterButton,
    ClearFiltersButton,
    FilterBar,
    FilterOptionsPill,
    FilterPill,
    FilterSearch,
} from "@/components/admin/filter-bar.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { type AdminPlayer } from "@/components/admin/player-row.tsx";
import { INTERACTION_ACTIONS } from "@/components/features/activity/interaction-row.tsx";
import {
    EMPTY_INTERACTION_FILTERS,
    TIME_PRESETS,
    areaLabel,
    hasInteractionFilters,
    parseCorner,
    type InteractionFilters,
    type InteractionType,
    type TimePreset,
} from "@/components/features/activity/lib/interaction-filters.ts";
import { cn } from "@/lib/utils.ts";
import { DIMENSIONS } from "@/lib/dimensions.ts";


const ACTION_OPTIONS = (Object.entries(INTERACTION_ACTIONS) as [InteractionType, (typeof INTERACTION_ACTIONS)[InteractionType]][]).map(
    ([value, action]) => ({ value, label: action.label, icon: action.icon }),
);

const DIMENSION_OPTIONS = DIMENSIONS.map((dimension) => ({ ...dimension, icon: <DimensionIcon dimension={dimension.value} /> }));

/** Filters that live behind "+ Filter" until they're set. */
type ExtraFilter = "players" | "area" | "time";

type Change = (updates: Partial<InteractionFilters>) => void;
type PlayerOf = (thornyId: number) => AdminPlayer | undefined;

/* ---- Players ------------------------------------------------------------- */

function PlayersPill({
    filters,
    onChange,
    playerOf,
    open,
    onOpenChange,
}: {
    filters: InteractionFilters;
    onChange: Change;
    playerOf: PlayerOf;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const names = filters.thornyIds.map((id) => playerOf(id)?.name ?? `#${id}`);
    const value = names.length === 0 ? undefined : names.length <= 2 ? names.join(", ") : `${names.length} players`;

    function add(user: UserOut) {
        if (!filters.thornyIds.includes(user.thorny_id)) onChange({ thornyIds: [...filters.thornyIds, user.thorny_id] });
    }

    return (
        <FilterPill
            label="Player"
            icon={<UsersIcon />}
            value={value}
            onClear={() => onChange({ thornyIds: [] })}
            open={open}
            onOpenChange={onOpenChange}
            contentClassName="w-72 p-2"
        >
            <div className="flex flex-col gap-2">
                {filters.thornyIds.length > 0 && (
                    <ul className="flex flex-col gap-0.5">
                        {filters.thornyIds.map((thornyId) => {
                            const player = playerOf(thornyId);
                            return (
                                <li key={thornyId} className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted/50">
                                    <PlayerHead xuid={player?.xuid} name={player?.name ?? ""} size={24} patron={player?.patron} />
                                    <span className="flex-1 truncate text-sm">{player?.name ?? `#${thornyId}`}</span>
                                    <button
                                        type="button"
                                        className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
                                        aria-label={`Remove ${player?.name ?? thornyId}`}
                                        onClick={() => onChange({ thornyIds: filters.thornyIds.filter((id) => id !== thornyId) })}
                                    >
                                        <XIcon className="size-3.5" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <PlayerPicker onSelect={add} align="start" placeholder="Name or gamertag…">
                    <Button variant="outline" size="sm" className="w-full justify-start font-normal text-muted-foreground">
                        <UsersIcon />
                        {filters.thornyIds.length > 0 ? "Add another player" : "Choose a player"}
                    </Button>
                </PlayerPicker>
                <p className="px-1 text-xs text-muted-foreground">Shows what any of them did.</p>
            </div>
        </FilterPill>
    );
}

/* ---- Area ---------------------------------------------------------------- */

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

/** Two corners are typed here and only applied together, so half an area never filters. */
function AreaPill({
    filters,
    onChange,
    onDraw,
    open,
    onOpenChange,
}: {
    filters: InteractionFilters;
    onChange: Change;
    onDraw: () => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const label = areaLabel(filters);
    const ready = parseCorner(from) && parseCorner(to);

    function openChange(next: boolean) {
        if (next) {
            setFrom(filters.from);
            setTo(filters.to);
        }
        onOpenChange(next);
    }

    return (
        <FilterPill
            label="Area"
            icon={<CubeIcon />}
            value={label && <span className="font-mono text-xs">{label}</span>}
            onClear={() => onChange({ from: EMPTY_INTERACTION_FILTERS.from, to: EMPTY_INTERACTION_FILTERS.to })}
            open={open}
            onOpenChange={openChange}
            contentClassName="w-80 p-3"
        >
            <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!ready) return;
                    onChange({ from, to });
                    onOpenChange(false);
                }}
            >
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        onOpenChange(false);
                        onDraw();
                    }}
                >
                    <MapTrifoldIcon />
                    Draw on the map
                </Button>
                <CornerInputs label="From corner" value={from} onChange={setFrom} />
                <CornerInputs label="To corner" value={to} onChange={setTo} />
                <p className="text-xs text-muted-foreground">Everything between the two corners, in any order.</p>
                <Button type="submit" size="sm" disabled={!ready}>
                    Apply area
                </Button>
            </form>
        </FilterPill>
    );
}

/* ---- Time ---------------------------------------------------------------- */

/** A date with a time, as an ISO string. New dates start at `defaultTime`. */
function DateTimeInput({ label, value, onChange, defaultTime }: { label: string; value: string; onChange: (value: string) => void; defaultTime: [number, number] }) {
    const date = value ? new Date(value) : undefined;
    // "To" covers its whole minute, so 23:59 includes events at 23:59:30.
    const endOfMinute = label === "To";
    function setTime(next: Date, hours: number, minutes: number) {
        next.setHours(hours, minutes, endOfMinute ? 59 : 0, endOfMinute ? 999 : 0);
    }
    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-full justify-start font-normal">
                        <CalendarBlankIcon />
                        {date ? format(date, "MMM d, HH:mm") : <span className="text-muted-foreground">{label === "From" ? "The start" : "Now"}</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={(day) => {
                            if (!day) return onChange("");
                            const next = new Date(day);
                            if (date) setTime(next, date.getHours(), date.getMinutes());
                            else setTime(next, defaultTime[0], defaultTime[1]);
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
                                setTime(next, hours, minutes);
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

function timeLabel(filters: InteractionFilters): string | undefined {
    if (filters.since) return TIME_PRESETS[filters.since].label;
    if (!filters.after && !filters.before) return undefined;
    const short = (value: string) => format(new Date(value), "MMM d, HH:mm");
    if (filters.after && filters.before) return `${short(filters.after)} – ${short(filters.before)}`;
    return filters.after ? `Since ${short(filters.after)}` : `Before ${short(filters.before)}`;
}

/** Quick windows back from now, or a custom range. */
function TimePill({ filters, onChange, open, onOpenChange }: { filters: InteractionFilters; onChange: Change; open: boolean; onOpenChange: (open: boolean) => void }) {
    const custom = !filters.since && Boolean(filters.after || filters.before);
    return (
        <FilterPill
            label="Time"
            icon={<ClockIcon />}
            value={timeLabel(filters)}
            onClear={() => onChange({ since: "", after: "", before: "" })}
            open={open}
            onOpenChange={onOpenChange}
            contentClassName="w-72 p-2"
        >
            <div className="flex flex-col gap-1">
                {(Object.entries(TIME_PRESETS) as [TimePreset, (typeof TIME_PRESETS)[TimePreset]][]).map(([key, preset]) => (
                    <button
                        key={key}
                        type="button"
                        className={cn(
                            "flex items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted/60",
                            filters.since === key && "bg-muted",
                        )}
                        onClick={() => {
                            onChange({ since: key, after: "", before: "" });
                            onOpenChange(false);
                        }}
                    >
                        {preset.label}
                        {filters.since === key && <span className="size-1.5 rounded-full bg-foreground" aria-hidden="true" />}
                    </button>
                ))}
                <div className={cn("mt-1 flex flex-col gap-2 rounded-md border-t px-1 pt-2", custom && "")}>
                    <span className="text-xs font-bold text-muted-foreground">Custom range</span>
                    <div className="grid grid-cols-2 gap-2">
                        <DateTimeInput label="From" value={filters.after} onChange={(after) => onChange({ since: "", after })} defaultTime={[0, 0]} />
                        <DateTimeInput label="To" value={filters.before} onChange={(before) => onChange({ since: "", before })} defaultTime={[23, 59]} />
                    </div>
                    {filters.after && filters.before && filters.after > filters.before && (
                        <p className="text-xs text-amber-500">From is after To, so nothing can match. Swap them.</p>
                    )}
                </div>
            </div>
        </FilterPill>
    );
}

/* ---- The bar ------------------------------------------------------------- */

/** Every set filter as a label and a way to remove it, newest-added last; for Backspace and the empty state. */
function activeFilters(filters: InteractionFilters, playerOf: PlayerOf): { key: string; label: string; clear: Partial<InteractionFilters> }[] {
    const list: { key: string; label: string; clear: Partial<InteractionFilters> }[] = [];
    if (filters.search.trim()) list.push({ key: "search", label: `Search “${filters.search.trim()}”`, clear: { search: "" } });
    if (filters.types.length > 0)
        list.push({ key: "action", label: `Action · ${filters.types.map((type) => INTERACTION_ACTIONS[type].label).join(", ")}`, clear: { types: [] } });
    if (filters.dimensions.length > 0)
        list.push({
            key: "dimension",
            label: `Dimension · ${DIMENSIONS.filter((d) => filters.dimensions.includes(d.value)).map((d) => d.label).join(", ")}`,
            clear: { dimensions: [] },
        });
    if (filters.thornyIds.length > 0)
        list.push({ key: "players", label: `Player · ${filters.thornyIds.map((id) => playerOf(id)?.name ?? `#${id}`).join(", ")}`, clear: { thornyIds: [] } });
    if (parseCorner(filters.from) && parseCorner(filters.to))
        list.push({ key: "area", label: "Area", clear: { from: EMPTY_INTERACTION_FILTERS.from, to: EMPTY_INTERACTION_FILTERS.to } });
    const time = timeLabel(filters);
    if (time) list.push({ key: "time", label: `Time · ${time}`, clear: { since: "", after: "", before: "" } });
    return list;
}

interface InteractionFilterBarProps {
    filters: InteractionFilters;
    /** What's in the search box, which can run ahead of `filters.search` while typing. */
    searchText: string;
    onSearchTextChange: (value: string) => void;
    onChange: Change;
    playerOf: PlayerOf;
    loading: boolean;
    /** Opens the map to draw the area on. */
    onDrawArea: () => void;
    /** Count, Live and Refresh, on the right. */
    end: React.ReactNode;
}

/**
 * The Activity log's filter bar: search, Action and Dimension always on the
 * bar, and Player, Area and Time added with + Filter (or F).
 */
function InteractionFilterBar({ filters, searchText, onSearchTextChange, onChange, playerOf, loading, onDrawArea, end }: InteractionFilterBarProps) {
    const [added, setAdded] = useState<ExtraFilter[]>([]);
    const [openPill, setOpenPill] = useState<string | null>(null);
    const isSet: Record<ExtraFilter, boolean> = {
        players: filters.thornyIds.length > 0,
        area: Boolean(parseCorner(filters.from) && parseCorner(filters.to)),
        time: Boolean(filters.since || filters.after || filters.before),
    };
    const shown = (key: ExtraFilter) => isSet[key] || added.includes(key);
    const openProps = (key: string) => ({
        open: openPill === key,
        onOpenChange: (open: boolean) => {
            setOpenPill(open ? key : null);
            // An added pill that's closed without a value goes back behind + Filter.
            if (!open && (key === "players" || key === "area" || key === "time") && !isSet[key]) {
                setAdded((current) => current.filter((item) => item !== key));
            }
        },
    });
    const addable = (
        [
            { key: "players", label: "Player", icon: <UsersIcon />, description: "What chosen players did" },
            { key: "area", label: "Area", icon: <CubeIcon />, description: "Drawn on the map or typed" },
            { key: "time", label: "Time", icon: <ClockIcon />, description: "Last hour, day, week or a range" },
        ] as const
    ).filter((filter) => !shown(filter.key));

    function removeLast() {
        const last = activeFilters({ ...filters, search: "" }, playerOf).at(-1);
        if (last) onChange(last.clear);
    }

    return (
        <FilterBar
            end={
                <>
                    {hasInteractionFilters(filters) && (
                        <ClearFiltersButton
                            onClear={() => {
                                onSearchTextChange("");
                                onChange(EMPTY_INTERACTION_FILTERS);
                                setAdded([]);
                            }}
                        />
                    )}
                    {end}
                </>
            }
        >
            <FilterSearch
                value={searchText}
                onChange={onSearchTextChange}
                placeholder="Search blocks or mobs…"
                loading={loading}
                onBackspaceEmpty={removeLast}
                hint={
                    <span className="rounded-sm bg-muted px-1 font-mono text-[11px] text-muted-foreground" title="% matches anything, e.g. %planks">
                        %
                    </span>
                }
            />
            <FilterOptionsPill
                label="Action"
                icon={<HandIcon />}
                options={ACTION_OPTIONS}
                selected={filters.types}
                onSelectedChange={(types) => onChange({ types })}
                {...openProps("action")}
            />
            <FilterOptionsPill
                label="Dimension"
                icon={<GlobeHemisphereWestIcon />}
                options={DIMENSION_OPTIONS}
                selected={filters.dimensions}
                onSelectedChange={(dimensions) => onChange({ dimensions })}
                {...openProps("dimension")}
            />
            {shown("players") && <PlayersPill filters={filters} onChange={onChange} playerOf={playerOf} {...openProps("players")} />}
            {shown("area") && <AreaPill filters={filters} onChange={onChange} onDraw={onDrawArea} {...openProps("area")} />}
            {shown("time") && <TimePill filters={filters} onChange={onChange} {...openProps("time")} />}
            <AddFilterButton
                filters={addable.map((filter) => ({ ...filter }))}
                onAdd={(key) => {
                    setAdded((current) => [...current, key as ExtraFilter]);
                    // Open it once it's on the bar.
                    requestAnimationFrame(() => setOpenPill(key));
                }}
            />
        </FilterBar>
    );
}

export { InteractionFilterBar, activeFilters };
