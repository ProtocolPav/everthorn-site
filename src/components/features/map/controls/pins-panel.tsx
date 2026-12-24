import React from "react";

import type { OnlineMember } from "@/api/nexuscore/model";
import type { Toggle } from "@/components/features/map/types";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { nearestPlayer } from "@/components/features/map/lib/nearest-player.ts";
import { scatterOf, spotOf } from "@/components/features/map/lib/pin-spots.ts";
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

/** The pins drop in one after another when the scene opens. */
const ENTRANCE_STEP_MS = 35;

const PATCH_HEIGHT = 96;
/** How far a patch reaches above the middle of its pin and name. */
const PATCH_ABOVE = 46;

/** About how wide a letter of a name is. */
const LETTER_WIDTH = 7.2;

function scattered(index: number) {
    const { x, y } = scatterOf(index);
    return `${x}px ${y}px`;
}

/** A CSS mask with a soft patch around every pin and its name. */
function softGround(pins: number, width: number) {
    return Array.from({ length: pins }, (_, index) => {
        const { x, y } = spotOf(index, width);
        const patchWidth = width / 3 + 16;
        const position = `${x - patchWidth / 2}px ${y - PATCH_ABOVE}px`;
        return `radial-gradient(closest-side, black 40%, transparent) ${position} / ${patchWidth}px ${PATCH_HEIGHT}px no-repeat`;
    }).join(", ");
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

            {/* A soft copy of the map behind each pin. Blurring what's below it live (backdrop-blur) makes phones stutter */}
            {size.width > 0 && (
                <div aria-hidden className="absolute inset-0" style={{ mask: softGround(pins.length, size.width) }}>
                    <MapPicture layer={layer} center={center} zoom={zoom - 1} width={280} height={240} className="blur-[2px]" />
                    <span className="absolute inset-0 bg-black/20" />
                </div>
            )}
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
                        style={{ translate: scattered(index), animationDelay: `${index * ENTRANCE_STEP_MS}ms` }}
                        className={cn(
                            "group flex h-21 animate-in fade-in-0 slide-in-from-top-4 duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] fill-mode-backwards motion-reduce:animate-none cursor-pointer touch-manipulation flex-col items-center gap-2 rounded-lg pt-3 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset",
                            !pin.visible && "focus-visible:ring-[#2b1a0b]",
                        )}
                    >
                        <StandingPin pin={pin} xuid={player?.xuid}>
                            <PinStatus
                                pin={pin}
                                online={pin.id === "players" ? online_players : undefined}
                                failed={failed_pins.includes(pin.id)}
                            />
                        </StandingPin>
                        {/* Shown, it wears the same label as on the map. Hidden, it's written on the parchment */}
                        <span
                            className={cn(
                                "flex h-5 items-center rounded-sm px-1.5 font-minecraft-seven text-xs leading-none whitespace-nowrap transition-colors duration-200",
                                pin.visible ? "bg-black/70 text-white" : "text-[#2b1a0b]",
                            )}
                        >
                            {pin.name}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}
