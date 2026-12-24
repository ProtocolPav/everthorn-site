import { useTime } from "@/components/features/map/hooks/use-daylight.ts";
import { skyAt, tintColour } from "@/components/features/map/lib/daylight.ts";
import type { Toggle } from "@/components/features/map/types";
import { useMapSpot } from "@/components/features/map/hooks/use-map-spot.ts";
import { cn } from "@/lib/utils";
import { MapPicture, voidColour } from "./map-picture";
import { SkyPicker, type SkyPickerProps } from "./sky-picker";

interface LayersPanelProps extends SkyPickerProps {
    layers: Toggle[];
    update_layers: (id: string) => void;
}

/** One window per layer, each looking at the same spot as the map. */
export function LayersPanel({ layers, update_layers, ...sky }: LayersPanelProps) {
    const { center, zoom } = useMapSpot();
    const time = useTime(sky.daylight);

    return (
        <>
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
                                    className="absolute inset-0 mix-blend-multiply transition-colors duration-300 motion-reduce:transition-none"
                                    style={{ backgroundColor: tintColour(skyAt(time)) }}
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
                    </div>
                ))}
            </div>
            {/* The only layer with a sky */}
            {layers.some(({ id, visible }) => id === "overworld" && visible) && <SkyPicker {...sky} />}
        </>
    );
}
