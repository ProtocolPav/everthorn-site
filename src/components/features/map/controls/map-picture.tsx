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

/** The new tiles fade in over the old picture (300ms), and only then does the old one fade out (300ms). */
const SWAP_MS = 600;

interface MapView {
    layer: string;
    tiles: PreviewTile[];
}

const tileId = ({ z, x, y }: PreviewTile) => `${z}/${x}/${y}`;
const viewId = ({ layer, tiles }: MapView) => `${layer}:${tiles.map(tileId).join()}`;

function MapPictureTile({ layer, tile, onSettled }: { layer: string; tile: PreviewTile; onSettled: () => void }) {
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
            onLoad={() => {
                setLoaded(true);
                onSettled();
            }}
            // Outside the rendered world there is no tile. It stays invisible, so it never looks broken
            onError={onSettled}
            className={cn(
                "absolute size-64 max-w-none transition-opacity duration-300 [image-rendering:pixelated]",
                loaded ? "opacity-100" : "opacity-0",
            )}
            style={{ left: `calc(50% + ${tile.left}px)`, top: `calc(50% + ${tile.top}px)` }}
        />
    );
}

/** The tiles of one view. Calls `onSettled` once, when each has loaded or turned out not to exist. */
function MapPictureView({ view, leaving, onSettled }: { view: MapView; leaving: boolean; onSettled: () => void }) {
    const waiting = React.useRef(view.tiles.length);

    return (
        <span className={cn("absolute inset-0 transition-opacity duration-300", leaving && "opacity-0 delay-300")}>
            {view.tiles.map((tile) => (
                <MapPictureTile
                    key={tileId(tile)}
                    layer={view.layer}
                    tile={tile}
                    onSettled={() => {
                        waiting.current -= 1;
                        if (waiting.current === 0) onSettled();
                    }}
                />
            ))}
        </span>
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

/**
 * A still picture of the real map. Fills its nearest positioned parent. When it moves somewhere else,
 * the old picture stays until the new one has loaded, so it never goes dark in between.
 */
export function MapPicture({ layer, center, zoom, width, height, className, ...props }: MapPictureProps) {
    const view: MapView = { layer, tiles: previewTiles(center, zoom, width, height) };
    const id = viewId(view);

    // Every place it moves to gets a number. Small moves only shift the same tiles, so they keep it
    const [current, setCurrent] = React.useState({ number: 0, id });
    if (current.id !== id) setCurrent({ number: current.number + 1, id });
    const { number } = current;
    const views = React.useRef(new Map<number, MapView>());
    if (current.id === id) views.current.set(number, view);

    // `base` is the last picture that was complete. It stays underneath until the current one is too
    const [settled, setSettled] = React.useState<number | null>(null);
    const [loaded, setLoaded] = React.useState<number | null>(null);
    const base = loaded !== null && loaded !== number ? loaded : settled;
    const oldView = base !== null && base !== number ? views.current.get(base) : undefined;
    const leaving = loaded === number;

    React.useEffect(() => {
        if (!leaving) return;
        const timer = setTimeout(() => {
            setSettled(number);
            for (const key of views.current.keys()) if (key !== number) views.current.delete(key);
        }, SWAP_MS);
        return () => clearTimeout(timer);
    }, [leaving, number]);

    return (
        <span data-slot="map-picture" className={cn("absolute inset-0", className)} {...props}>
            {oldView && <MapPictureView key={base} view={oldView} leaving={leaving} onSettled={() => undefined} />}
            <MapPictureView
                key={number}
                view={view}
                leaving={false}
                onSettled={() => {
                    setSettled(base ?? number);
                    if (base !== null) setLoaded(number);
                }}
            />
        </span>
    );
}
