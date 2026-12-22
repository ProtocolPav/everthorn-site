import { WarningIcon } from "@phosphor-icons/react";

import type { Toggle } from "@/components/features/map/types";
import { cn } from "@/lib/utils";
import type { PinsConceptProps } from "./pins-panel";

interface PinSlotProps {
    pin: Toggle;
    /** Live number in the corner. */
    count?: number;
    failed: boolean;
    onToggle: () => void;
}

/**
 * One kind of pin, held like an item in an inventory slot. The slot looks the way its pins do on the
 * map: grey when hidden.
 */
function PinSlot({ pin, count, failed, onToggle }: PinSlotProps) {
    return (
        <div
            data-slot="map-pin-slot"
            className={cn(
                "group relative h-23 rounded-lg transition-colors duration-200",
                pin.visible ? "bg-white/12 hover:bg-white/18" : "bg-black/25 hover:bg-white/8",
            )}
        >
            <button
                type="button"
                aria-pressed={pin.visible}
                title={pin.visible ? `Hide ${pin.name.toLowerCase()}` : `Show ${pin.name.toLowerCase()}`}
                onClick={onToggle}
                className="flex size-full cursor-pointer touch-manipulation flex-col items-center justify-end gap-1.5 rounded-lg pb-2 outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
                <img
                    src={pin.image}
                    alt=""
                    draggable={false}
                    className={cn(
                        "size-8 object-contain transition-[opacity,scale,filter] duration-200 ease-out [image-rendering:pixelated] group-hover:scale-110 group-active:scale-95 motion-reduce:transition-none",
                        !pin.visible && "opacity-45 grayscale",
                    )}
                />
                <span
                    className={cn(
                        "rounded-sm px-1.5 py-1 font-minecraft-seven text-xs leading-none whitespace-nowrap transition-colors duration-200",
                        pin.visible ? "text-white" : "text-white/60",
                    )}
                >
                    {pin.name}
                </span>
            </button>

            {pin.visible && failed && (
                <span role="img" aria-label="Can't update" title="Can't update" className="absolute top-1.5 left-1.5 text-amber-400">
                    <WarningIcon weight="fill" className="size-4" />
                </span>
            )}
            {pin.visible && !failed && count !== undefined && (
                <span
                    title={`${count} online`}
                    className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 font-minecraft-seven text-xs leading-none"
                >
                    <span className="size-1.5 rounded-full bg-green-400" />
                    {count}
                    <span className="sr-only">online</span>
                </span>
            )}
        </div>
    );
}

export function PinsSlots({ pins, toggle_pin, online_players, failed_pins }: PinsConceptProps) {
    return (
        <div role="group" aria-label="Map pins" className="grid grid-cols-3 gap-1">
            {pins.map((pin) => (
                <PinSlot
                    key={pin.id}
                    pin={pin}
                    count={pin.id === "players" ? online_players : undefined}
                    failed={failed_pins.includes(pin.id)}
                    onToggle={() => toggle_pin(pin.id)}
                />
            ))}
        </div>
    );
}
