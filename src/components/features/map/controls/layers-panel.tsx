import { MoonIcon, SunHorizonIcon, SunIcon } from "@phosphor-icons/react";

import { SKIES, tintColour, type TimeOfDay } from "@/components/features/map/lib/daylight.ts";
import type { Toggle } from "@/components/features/map/types";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { cn } from "@/lib/utils";
import { MapPicture, voidColour } from "./map-picture";

interface LayersPanelProps {
    layers: Toggle[];
    update_layers: (id: string) => void;
    time: TimeOfDay;
    set_time: (time: TimeOfDay) => void;
}

const TIMES = [
    { id: "day", name: "Day", icon: SunIcon },
    { id: "dusk", name: "Dusk", icon: SunHorizonIcon },
    { id: "night", name: "Night", icon: MoonIcon },
] as const;

/**
 * Every time is one press away, on the only layer with a sun.
 *
 * TODO: Temporary. Remove this switcher once the map gets the time from the live world (request 17 in
 * docs/api/nexuscore-requests.md), along with `set_time` and the saved choice in `use-daylight.ts`.
 */
function TimePicker({ time, set_time }: Pick<LayersPanelProps, "time" | "set_time">) {
    return (
        <div
            role="group"
            aria-label="Time of day"
            className="absolute top-1 right-1 flex animate-in rounded-md bg-black/55 fade-in-0 duration-200 motion-reduce:animate-none"
        >
            {TIMES.map(({ id, name, icon: Icon }) => (
                <button
                    key={id}
                    type="button"
                    aria-label={name}
                    title={name}
                    aria-pressed={time === id}
                    onClick={() => set_time(id)}
                    className={cn(
                        "flex size-7 cursor-pointer touch-manipulation items-center justify-center rounded-md outline-none transition-[background-color,color,scale] duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-white/70 pointer-coarse:size-8",
                        time === id ? "bg-white text-black" : "text-white/75 hover:text-white",
                    )}
                >
                    <Icon weight="fill" className="size-4" />
                </button>
            ))}
        </div>
    );
}

/** One window per layer, each looking at the same spot as the map. */
export function LayersPanel({ layers, update_layers, time, set_time }: LayersPanelProps) {
    const { center, zoom } = useMapSpot();

    return (
        <div role="group" aria-label="Map layer" className="grid grid-cols-2 gap-1">
            {layers.map((layer) => (
                <div key={layer.id} className="relative">
                    <button
                        type="button"
                        aria-pressed={layer.visible}
                        onClick={() => update_layers(layer.id)}
                        className={cn(
                            "group relative isolate block h-23 w-full cursor-pointer touch-manipulation overflow-hidden rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                            voidColour(layer.id),
                        )}
                    >
                        <MapPicture
                            layer={layer.id}
                            center={center}
                            // One level further out than the map itself
                            zoom={zoom - 1}
                            width={140}
                            height={96}
                            className={cn(
                                "transition-[opacity,scale] duration-300 ease-out group-hover:scale-105 group-active:scale-100 motion-reduce:transition-none",
                                !layer.visible && "opacity-75 group-hover:opacity-100",
                            )}
                        />
                        {layer.id === "overworld" && (
                            <span
                                className="absolute inset-0 mix-blend-multiply transition-colors duration-900 motion-reduce:transition-none"
                                style={{ backgroundColor: tintColour(SKIES[time]) }}
                            />
                        )}
                        <span className="absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-black/85 to-transparent" />
                        <span
                            className={cn(
                                "absolute bottom-1 left-1 flex h-6 max-w-[calc(100%-0.5rem)] items-center gap-1.5 rounded-md px-1.5 transition-colors duration-200",
                                layer.visible ? "bg-white text-black" : "text-white",
                            )}
                        >
                            <img src={layer.image} alt="" className="size-4 object-contain" />
                            <span className="truncate font-minecraft-seven text-xs leading-none">{layer.name}</span>
                        </span>
                    </button>
                    {layer.id === "overworld" && layer.visible && <TimePicker time={time} set_time={set_time} />}
                </div>
            ))}
        </div>
    );
}
