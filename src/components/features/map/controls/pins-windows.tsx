import React from "react";
import { WarningIcon } from "@phosphor-icons/react";

import type { Toggle } from "@/components/features/map/types";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { nearestSamples, type PinSample } from "@/components/features/map/lib/pin-samples.ts";
import { cn } from "@/lib/utils";
import { MapPicture, voidColour } from "./map-picture";
import { HIDDEN_PIN } from "./pin-parts";
import type { PinsConceptProps } from "./pins-panel";

/** Close enough to recognise the place: one block per pixel. */
const PLACE_ZOOM = 6;

interface PinWindowProps {
    pin: Toggle;
    sample: PinSample;
    count?: number;
    failed: boolean;
    onPress: () => void;
}

/** One kind of pin on a real piece of the map, drawn the way the map would draw it right now. */
function PinWindow({ pin, sample, count, failed, onPress }: PinWindowProps) {
    return (
        <button
            type="button"
            data-slot="map-pin-window"
            aria-pressed={pin.visible}
            onClick={onPress}
            className={cn(
                "group relative h-19 cursor-pointer touch-manipulation overflow-hidden rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                voidColour(sample.layer),
            )}
        >
            {/* The place itself sits above the name, not in the middle of the window */}
            <MapPicture
                layer={sample.layer}
                center={sample.center}
                zoom={PLACE_ZOOM}
                width={140}
                height={112}
                className={cn(
                    "bottom-9 transition-[opacity,scale] duration-300 ease-out group-hover:scale-105 group-active:scale-100 motion-reduce:transition-none",
                    !pin.visible && "opacity-35 group-hover:opacity-60",
                )}
            />
            <span className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-black/85 to-transparent" />

            <span className="absolute inset-x-1.5 top-2 flex h-8 items-center justify-center">
                <img
                    src={pin.image}
                    alt=""
                    draggable={false}
                    className={cn(
                        "size-7 shrink-0 object-contain transition-[opacity,scale,filter] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] [image-rendering:pixelated] motion-reduce:transition-none",
                        !pin.visible && HIDDEN_PIN,
                    )}
                />
                            </span>

            <span
                className={cn(
                    "absolute inset-x-2 bottom-2 flex items-center justify-between font-minecraft-seven text-xs leading-none transition-colors duration-200",
                    pin.visible ? "text-white" : "text-white/60",
                )}
            >
                {pin.name}
                {pin.visible && failed && (
                    <WarningIcon role="img" aria-label="Can't update" weight="fill" className="size-4 text-amber-400" />
                )}
                {pin.visible && !failed && count !== undefined && (
                    <span className="flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-green-400" />
                        {count}
                    </span>
                )}
            </span>
        </button>
    );
}

export function PinsWindows({ pins, toggle_pin, online_players, failed_pins, layer, projects, players, places }: PinsConceptProps) {
    const { center } = useMapSpot();
    const samples = React.useMemo(
        () => nearestSamples({ projects, players, places }, center, layer),
        // Player positions refresh every second. The picture only moves when the map does, or when someone joins or leaves
        [projects, players.length, places, center, layer],
    );

    return (
        <div role="group" aria-label="Map pins" className="grid grid-cols-2 gap-1">
            {pins.map((pin) => (
                <PinWindow
                    key={pin.id}
                    pin={pin}
                    // With nothing of its kind to look at, it shows the spot the map is on
                    sample={samples[pin.id] ?? { name: pin.name, center, layer }}
                    count={pin.id === "players" ? online_players : undefined}
                    failed={failed_pins.includes(pin.id)}
                    onPress={() => toggle_pin(pin.id)}
                />
            ))}
        </div>
    );
}
