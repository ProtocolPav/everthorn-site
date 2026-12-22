import { CheckIcon, EyeSlashIcon, StackIcon } from "@phosphor-icons/react";

import { MapMenu, MapMenuRow, useMapMenuGroup } from "@/components/features/map/controls/map-menu.tsx";
import type { Toggle } from "@/components/features/map/types";
import { useCoarsePointer } from "@/hooks/use-coarse-pointer.ts";
import { cn } from "@/lib/utils";

interface LayersControlProps {
    layers: Toggle[];
    update_layers: (id: string) => void;
}

const MENU_ID = "layers";

export function LayersControl({ layers, update_layers }: LayersControlProps) {
    const { close } = useMapMenuGroup();
    const isTouch = useCoarsePointer();
    const activeLayer = layers.find((layer) => layer.visible);

    const select = (id: string) => {
        update_layers(id);
        // On a phone the menu covers the map you just switched to
        if (isTouch) close(MENU_ID);
    };

    return (
        <MapMenu
            id={MENU_ID}
            icon={StackIcon}
            title="Map layers"
            footer="Choose which layer to view"
            triggerLabel={activeLayer ? `Map layer: ${activeLayer.name}` : "Map layers"}
            trigger={
                activeLayer?.image ? (
                    <img src={activeLayer.image} alt="" className="size-5 object-contain" />
                ) : (
                    <StackIcon weight="fill" className="size-5 text-primary" />
                )
            }
        >
            {layers.map((layer) => (
                <MapMenuRow
                    key={layer.id}
                    item={layer}
                    status={layer.visible ? "Active" : "Hidden"}
                    tone={layer.visible ? "blue" : "off"}
                    onSelect={() => select(layer.id)}
                    detail={
                        layer.description && (
                            <span
                                className={cn(
                                    "shrink-0 rounded bg-muted/50 px-1 py-0.5 font-mono text-[10px] font-medium leading-none",
                                    layer.visible ? "text-foreground/70" : "text-muted-foreground/60",
                                )}
                            >
                                Y: {layer.description}
                            </span>
                        )
                    }
                    indicator={
                        <span
                            className={cn(
                                "flex size-7 shrink-0 items-center justify-center rounded-lg transition-all",
                                layer.visible
                                    ? "bg-gradient-to-br from-blue-500/20 to-blue-500/10 text-blue-600 dark:text-blue-400"
                                    : "bg-muted/30 text-muted-foreground/50",
                            )}
                        >
                            {layer.visible ? <CheckIcon weight="bold" size={14} /> : <EyeSlashIcon size={14} />}
                        </span>
                    }
                />
            ))}
        </MapMenu>
    );
}
