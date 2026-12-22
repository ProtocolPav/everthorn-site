import { WarningIcon } from "@phosphor-icons/react";

import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { cn } from "@/lib/utils";
import { MapPicture, voidColour } from "./map-picture";
import { HIDDEN_PIN, PinNamePlate } from "./pin-parts";
import type { PinsConceptProps } from "./pins-panel";

const PINS_PER_ROW = 3;

/** One piece of the map with every kind of pin standing on it. */
export function PinsScene({ pins, toggle_pin, online_players, failed_pins, layer }: PinsConceptProps) {
    const { center, zoom } = useMapSpot();

    return (
        <div
            role="group"
            aria-label="Map pins"
            className={cn("relative overflow-hidden rounded-lg", voidColour(layer))}
        >
            <MapPicture layer={layer} center={center} zoom={zoom - 1} width={280} height={240} className="opacity-65" />

            <div className="relative grid grid-cols-3 pt-1 pb-5">
                {pins.map((pin, index) => (
                    <button
                        key={pin.id}
                        type="button"
                        data-slot="map-scene-pin"
                        aria-pressed={pin.visible}
                        onClick={() => toggle_pin(pin.id)}
                        className={cn(
                            "group relative flex h-19 cursor-pointer touch-manipulation flex-col items-center gap-1 rounded-lg pt-3 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset",
                            // The middle column stands lower, so they look placed rather than lined up
                            (index % PINS_PER_ROW) === 1 && "translate-y-3",
                        )}
                    >
                        <span className="relative">
                            <span
                                className={cn(
                                    "absolute inset-x-1 -bottom-1 h-2 rounded-[50%] bg-black/50 transition-[scale,opacity] duration-250 motion-reduce:transition-none",
                                    !pin.visible && "scale-60 opacity-60",
                                )}
                            />
                            <img
                                src={pin.image}
                                alt=""
                                draggable={false}
                                className={cn(
                                    "relative size-9 origin-bottom object-contain transition-[opacity,scale,translate,filter] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] [image-rendering:pixelated] group-hover:-translate-y-0.5 group-active:scale-90 motion-reduce:transition-none",
                                    !pin.visible && HIDDEN_PIN,
                                )}
                            />
                            {pin.visible && failed_pins.includes(pin.id) && (
                                <WarningIcon
                                    role="img"
                                    aria-label="Can't update"
                                    weight="fill"
                                    className="absolute -top-1.5 -right-2 size-4 text-amber-400"
                                />
                            )}
                        </span>
                        <PinNamePlate
                            className={cn(
                                "mt-0.5 flex items-center gap-1 transition-colors duration-200",
                                !pin.visible && "text-white/70",
                            )}
                        >
                            {pin.name}
                            {pin.id === "players" && pin.visible && online_players !== undefined && (
                                <>
                                    <span className="size-1.5 rounded-full bg-green-400" />
                                    {online_players}
                                </>
                            )}
                        </PinNamePlate>
                    </button>
                ))}
            </div>
        </div>
    );
}
