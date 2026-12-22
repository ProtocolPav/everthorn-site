import React from "react";

import { previewTiles, tileUrlTemplate, type PreviewTile } from "@/components/features/map/lib/tiles.ts";
import { cn } from "@/lib/utils";

/** What shows where a layer has no blocks: its own kind of darkness, not a dead black hole. */
const VOID_COLOURS: Record<string, string> = {
    overworld: "bg-[#0d1b2e]",
    subway: "bg-[#1b1b1e]",
    nether: "bg-[#2a0d0b]",
    the_end: "bg-[#191226]",
};

export function voidColour(layer: string) {
    return VOID_COLOURS[layer] ?? VOID_COLOURS.overworld;
}

function MapPictureTile({ layer, tile }: { layer: string; tile: PreviewTile }) {
    const [loaded, setLoaded] = React.useState(false);
    const src = tileUrlTemplate(layer)
        .replace("{z}", String(tile.z))
        .replace("{x}", String(tile.x))
        .replace("{y}", String(tile.y));

    return (
        <img
            src={src}
            alt=""
            draggable={false}
            // Stays invisible until it has loaded, so tiles outside the rendered world never look broken
            onLoad={() => setLoaded(true)}
            className={cn(
                "absolute size-64 max-w-none transition-opacity duration-300 [image-rendering:pixelated]",
                loaded ? "opacity-100" : "opacity-0",
            )}
            style={{ left: `calc(50% + ${tile.left}px)`, top: `calc(50% + ${tile.top}px)` }}
        />
    );
}

interface MapPictureProps extends React.ComponentProps<"span"> {
    layer: string;
    /** Minecraft `[x, z]` in the middle of the picture. */
    center: number[];
    zoom: number;
    /** At least as big as the picture gets on screen, so tiles always reach its edges. */
    width: number;
    height: number;
}

/** A still picture of the real map. Fills its nearest positioned parent. */
export function MapPicture({ layer, center, zoom, width, height, className, ...props }: MapPictureProps) {
    return (
        <span data-slot="map-picture" className={cn("absolute inset-0", className)} {...props}>
            {previewTiles(center, zoom, width, height).map((tile) => (
                <MapPictureTile key={`${layer}/${tile.z}/${tile.x}/${tile.y}`} layer={layer} tile={tile} />
            ))}
        </span>
    );
}
