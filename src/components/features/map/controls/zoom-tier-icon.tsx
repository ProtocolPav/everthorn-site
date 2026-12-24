import { cn } from "@/lib/utils";
import type { ZoomTierId } from "@/components/features/map/lib/edge-zoom.ts";

interface TierImage {
    src: string;
    /** Flat pixel art that should keep hard pixel edges when scaled. */
    pixelated?: boolean;
}

const IMAGES: Record<ZoomTierId, TierImage> = {
    phantom: { src: "/map/ui/zoom/phantom.webp" },
    elytra: { src: "/map/ui/zoom/elytra.png", pixelated: true },
    parrot: { src: "/map/ui/zoom/parrot.webp" },
    bee: { src: "/map/ui/zoom/bee.webp" },
    silverfish: { src: "/map/ui/zoom/silverfish.webp" },
};

/** Warm the cache so an icon doesn't pop in the first time its tier is reached mid-drag. */
export function preloadZoomTierImages() {
    for (const image of Object.values(IMAGES)) new Image().src = image.src;
}

/** Artwork for a zoom tier: what's flying (or crawling) at this height. */
export function ZoomTierIcon({ tier, className }: { tier: ZoomTierId; className?: string }) {
    const image = IMAGES[tier];
    return (
        <img
            src={image.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={cn(
                // Cut out like a sticker, so every kind of artwork reads on every kind of land
                "object-contain [filter:drop-shadow(1.5px_0_0_white)_drop-shadow(-1.5px_0_0_white)_drop-shadow(0_1.5px_0_white)_drop-shadow(0_-1.5px_0_white)_drop-shadow(0_2px_3px_rgb(0_0_0/0.55))]",
                image.pixelated && "[image-rendering:pixelated]",
                className,
            )}
        />
    );
}
