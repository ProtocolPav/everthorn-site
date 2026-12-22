import React from "react";

import type { OnlineMember } from "@/api/nexuscore/model";
import type { Toggle } from "@/components/features/map/types";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { nearestPlayer } from "@/components/features/map/lib/nearest-player.ts";
import { cn } from "@/lib/utils";
import { MapPicture, voidColour } from "./map-picture";
import { Parchment } from "./parchment";
import { PinStatus, StandingPin, pointAtProps } from "./pin-parts";

interface PinsPanelProps {
    pins: Toggle[];
    /** Shows or hides a kind of pin. */
    toggle_pin: (id: string) => void;
    /** Makes a kind of pin stand out on the map, or none. */
    point_at_pin: (id: string | null) => void;
    /** Undefined until it's known. */
    online_players?: number;
    /** Ids of the pins whose data couldn't be loaded or refreshed. */
    failed_pins: string[];
    /** The map layer being viewed. */
    layer: string;
    players: OnlineMember[];
}

const PINS_PER_ROW = 3;
/** The pins drop in one after another when the scene opens. */
const ENTRANCE_STEP_MS = 35;

/** The height of a pin with its name (`h-21`), and how much lower the middle column stands (`translate-y-3`). */
const PIN_HEIGHT = 84;
const LOWER_BY = 12;
/** About how wide a letter of a name is. */
const LETTER_WIDTH = 7.2;

/** Where the middle of a pin and its name is, in pixels. */
function spotOf(index: number, width: number) {
    const column = index % PINS_PER_ROW;
    return {
        x: ((column + 0.5) * width) / PINS_PER_ROW,
        y: (Math.floor(index / PINS_PER_ROW) + 0.5) * PIN_HEIGHT + (column === 1 ? LOWER_BY : 0),
    };
}

/** The middle column stands lower, so the pins look placed rather than lined up. */
function standsLower(index: number) {
    return index % PINS_PER_ROW === 1 && "translate-y-3";
}

/** One piece of the map with every kind of pin standing on it. Around the hidden ones it's an old parchment map, and showing them fills in its colour. */
export function PinsPanel({ pins, toggle_pin, point_at_pin, online_players, failed_pins, layer, players }: PinsPanelProps) {
    const { center, zoom } = useMapSpot();

    // Positions refresh every second. The head only changes when the map moves, or when someone joins or leaves
    const playerIds = players.map((player) => player.thorny_id).join();
    const player = React.useMemo(() => nearestPlayer(players, center, layer), [playerIds, center, layer]);

    // The panel can fold away under the mouse, which then never leaves the pin
    React.useEffect(() => () => point_at_pin(null), [point_at_pin]);

    const scene = React.useRef<HTMLDivElement>(null);
    const [size, setSize] = React.useState({ width: 0, height: 0 });
    React.useEffect(() => {
        if (!scene.current) return;
        const observer = new ResizeObserver(([{ contentRect }]) => {
            setSize({ width: contentRect.width, height: contentRect.height });
        });
        observer.observe(scene.current);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={scene}
            role="group"
            aria-label="Map pins"
            className={cn("relative isolate overflow-hidden rounded-lg [clip-path:inset(0_round_var(--radius-lg))]", voidColour(layer))}
        >
            <MapPicture layer={layer} center={center} zoom={zoom - 1} width={280} height={240} className="opacity-90" />

            <div aria-hidden className="absolute inset-0 grid grid-cols-3 pb-5">
                {pins.map((pin, index) => (
                    <span key={pin.id} className={cn("relative", standsLower(index))}>
                        <span className="absolute -inset-x-2 -top-1 -bottom-2 bg-black/20 mask-radial-[closest-side] mask-radial-from-40% backdrop-blur-[2px]" />
                    </span>
                ))}
            </div>
            <Parchment
                width={size.width}
                height={size.height}
                spots={pins.map((pin, index) => ({ ...spotOf(index, size.width), nameWidth: pin.name.length * LETTER_WIDTH, hidden: !pin.visible }))}
                darkGround={layer === "nether" || layer === "the_end"}
            />

            <div className="relative grid grid-cols-3 pb-5">
                {pins.map((pin, index) => (
                    <button
                        key={pin.id}
                        type="button"
                        data-slot="map-scene-pin"
                        aria-pressed={pin.visible}
                        onClick={() => toggle_pin(pin.id)}
                        {...pointAtProps(pin.id, point_at_pin)}
                        style={{ animationDelay: `${index * ENTRANCE_STEP_MS}ms` }}
                        className={cn(
                            "group flex h-21 animate-in fade-in-0 slide-in-from-top-4 duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] fill-mode-backwards motion-reduce:animate-none cursor-pointer touch-manipulation flex-col items-center gap-2 rounded-lg pt-3 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset",
                            !pin.visible && "focus-visible:ring-[#2b1a0b]",
                            standsLower(index),
                        )}
                    >
                        <StandingPin pin={pin} xuid={player?.xuid} />
                        {/* Shown, it wears the same label as on the map. Hidden, it's written on the parchment */}
                        <span
                            className={cn(
                                "flex h-5 items-center gap-1.5 rounded-sm px-1.5 font-minecraft-seven text-xs leading-none whitespace-nowrap transition-colors duration-200",
                                pin.visible ? "bg-black/70 text-white" : "text-[#2b1a0b]",
                            )}
                        >
                            {pin.name}
                            <PinStatus
                                pin={pin}
                                online={pin.id === "players" ? online_players : undefined}
                                failed={failed_pins.includes(pin.id)}
                            />
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}
