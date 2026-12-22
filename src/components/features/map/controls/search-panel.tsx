import React from "react";
import { MapPinIcon, XIcon } from "@phosphor-icons/react";

import { DEFAULT_LAYERS, DEFAULT_PINS } from "@/components/features/map/config/map-defaults.ts";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { usePlayerHead } from "@/components/features/map/hooks/use-player-head.ts";
import { useVisitPlace } from "@/components/features/map/hooks/use-visit-place.ts";
import { SPOT, nearbyPlaces, readSpot, searchPlaces, type Place } from "@/components/features/map/lib/map-search.ts";
import type { Toggle } from "@/components/features/map/types";
import { useVisibleHeight } from "@/hooks/use-visible-height.ts";
import { cn } from "@/lib/utils";

const MOST_RESULTS = 10;
/** Before anything is typed. */
const MOST_PLAYERS = 4;
const NEARBY = 5;
/** What's above and below the list on the screen: the bar, the text field and some air. */
const AROUND_LIST_PX = 124;

function PlaceIcon({ place }: { place: Place }) {
    const head = usePlayerHead(place.kind === "players" ? place.xuid : undefined);
    if (place.kind === SPOT) return <MapPinIcon weight="fill" className="size-5" />;
    return (
        <img
            src={head ?? DEFAULT_PINS.find((pin) => pin.id === place.kind)?.image}
            alt=""
            draggable={false}
            className={cn(
                "size-6 object-contain [image-rendering:pixelated]",
                place.kind === "players" && "size-5 rounded-[16.7%]",
                place.hidden && "opacity-60",
            )}
        />
    );
}

interface SearchPanelProps {
    /** Every project and pin. */
    places: Place[];
    /** Everyone online. */
    online: Place[];
    pins: Toggle[];
    /** The map layer being viewed. */
    layer: string;
    /** Some places couldn't be loaded. */
    failed: boolean;
    query: string;
    onQueryChange: (query: string) => void;
    /** Opened on purpose, and not only by passing over it: ready to type. */
    focused: boolean;
    /** Typing keeps the panel open. */
    onHold: () => void;
    /** Shows a place's layer and its kind of pin. */
    onReveal: (place: Place) => void;
    onClose: () => void;
}

/** Finds places, players and coordinates, and takes you there. Before you type, it lists who's online and what's close by. */
export function SearchPanel({ places, online, pins, layer, failed, query, onQueryChange, focused, onHold, onReveal, onClose }: SearchPanelProps) {
    const listId = React.useId();
    const input = React.useRef<HTMLInputElement>(null);
    const { center } = useMapSpot();
    const visibleHeight = useVisibleHeight();
    const isShown = (kind: string) => pins.some((pin) => pin.id === kind && pin.visible);
    const visit = useVisitPlace({ layer, isShown, places, onReveal });

    const isTyping = query.trim() !== "";
    const nearby = React.useMemo(
        () => nearbyPlaces(places.filter(({ kind }) => pins.some((pin) => pin.id === kind && pin.visible)), center, layer, NEARBY),
        [places, pins, center, layer],
    );
    const found = React.useMemo(() => {
        if (!isTyping) return [...online.slice(0, MOST_PLAYERS), ...nearby];
        const spot = readSpot(query, layer);
        return [...(spot ? [spot] : []), ...searchPlaces(query, [...online, ...places])];
    }, [isTyping, query, online, places, nearby, layer]);
    const results = found.slice(0, MOST_RESULTS);
    const more = found.length - results.length;

    // By id, so it stays on the same place when someone joins or leaves
    const [pointedId, setPointedId] = React.useState<string | null>(null);
    const pointed = results.findIndex((place) => place.id === pointedId);
    const active = pointed >= 0 ? pointed : isTyping ? 0 : -1;
    const optionId = (index: number) => `${listId}-${index}`;

    // Before the browser draws: phones only bring up the keyboard right after a tap
    React.useLayoutEffect(() => {
        if (!focused) return;
        input.current?.focus({ preventScroll: true });
        // Typing replaces what's left of an earlier search
        input.current?.select();
    }, [focused]);

    // The next search starts empty. Not sooner, so the list doesn't change while it folds away
    const isDone = React.useRef(false);
    React.useEffect(
        () => () => {
            if (isDone.current) onQueryChange("");
        },
        [onQueryChange],
    );

    const go = (place: Place) => {
        isDone.current = true;
        input.current?.blur();
        onClose();
        visit(place);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.nativeEvent.isComposing || results.length === 0) return;
        if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            go(results[active]);
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        const next = active < 0 && step < 0 ? results.length - 1 : (active + step + results.length) % results.length;
        setPointedId(results[next].id);
        document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    };

    return (
        <div role="search" data-slot="map-search">
            <div className="relative">
                <input
                    ref={input}
                    type="text"
                    role="combobox"
                    aria-label="Search the map"
                    aria-expanded={results.length > 0}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                    placeholder="Find a place or player"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    maxLength={60}
                    value={query}
                    onFocus={onHold}
                    onChange={(e) => {
                        onQueryChange(e.target.value);
                        setPointedId(null);
                    }}
                    onKeyDown={handleKeyDown}
                    // Phones zoom the page in on text smaller than 16px. And the map around it can't be selected, but this must be
                    className="h-9 w-full rounded-lg bg-white/10 pr-9 pl-3 font-minecraft-seven text-sm text-white outline-none select-text transition-colors duration-150 placeholder:text-white/60 focus:bg-white/15 pointer-coarse:text-base"
                />
                {query && (
                    <button
                        type="button"
                        aria-label="Clear"
                        onClick={() => {
                            onQueryChange("");
                            input.current?.focus({ preventScroll: true });
                        }}
                        className="absolute top-0 right-0 flex size-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-white/70 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95"
                    >
                        <XIcon weight="bold" className="size-4" />
                    </button>
                )}
            </div>

            <ul
                id={listId}
                role="listbox"
                aria-label={isTyping ? "Results" : "Online and close by"}
                className={cn("overflow-y-auto overscroll-contain", results.length > 0 && "pt-1")}
                style={{ maxHeight: visibleHeight - AROUND_LIST_PX }}
            >
                {results.map((place, index) => {
                    const elsewhere = place.layer === layer ? undefined : DEFAULT_LAYERS.find(({ id }) => id === place.layer);
                    return (
                        <li
                            key={place.id}
                            id={optionId(index)}
                            role="option"
                            aria-selected={index === active}
                            data-slot="map-search-result"
                            // Keeps the keyboard up until the tap is through, or the list would move under the finger
                            onMouseDown={(e) => e.preventDefault()}
                            onPointerMove={(e) => {
                                if (e.pointerType === "mouse") setPointedId(place.id);
                            }}
                            onClick={() => go(place)}
                            className="flex h-9 cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-2 text-white transition-colors duration-100 active:bg-white/20 aria-selected:bg-white/15 pointer-coarse:h-10"
                        >
                            <span className="flex size-6 shrink-0 items-center justify-center">
                                <PlaceIcon place={place} />
                            </span>
                            <span className="min-w-0 flex-1 truncate font-minecraft-seven text-sm leading-normal">{place.name}</span>
                            <span className="sr-only">{DEFAULT_PINS.find((pin) => pin.id === place.kind)?.name}</span>
                            {elsewhere && (
                                <img src={elsewhere.image} alt={`in ${elsewhere.name}`} title={elsewhere.name} className="size-4 shrink-0 object-contain" />
                            )}
                        </li>
                    );
                })}
            </ul>

            {(more > 0 || (isTyping && results.length === 0)) && (
                <p role="status" className="px-2 pt-2 pb-1.5 text-xs text-white/70">
                    {more > 0
                        ? `${more} more. Keep typing to narrow it down.`
                        : failed
                          ? "Nothing found, but some places couldn't be loaded."
                          : "Nothing found. Offline players aren't on the map."}
                </p>
            )}
        </div>
    );
}
