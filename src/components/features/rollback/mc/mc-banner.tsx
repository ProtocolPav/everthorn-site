import { motion, useReducedMotion } from "motion/react";

import { BANNER_BASE, bannerPattern, dyeHex } from "@/components/features/rollback/lib/mc-assets.ts";
import { cn } from "@/lib/utils.ts";
import type { BannerOut } from "@/components/features/rollback/types";

interface McBannerProps extends React.ComponentProps<"div"> {
    banner: BannerOut;
    /** Width in CSS pixels; the banner is 1:2. */
    width?: number;
    /** How many layers (after the base) to show; for weaving one at a time. */
    visibleLayers?: number;
    /** Animate each layer as it appears. */
    animated?: boolean;
}

function maskStyle(src: string): React.CSSProperties {
    return {
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        // Keeps the 20×40 patterns crisp when scaled up.
        imageRendering: "pixelated",
    };
}

/**
 * A banner drawn from real pattern textures: each layer is its dye colour
 * cut out by the pattern's mask, with the base texture's shading on top.
 * The same layers NexusCore stores and Amethyst can place in game.
 */
function McBanner({ banner, width = 120, visibleLayers, animated = false, className, style, ...props }: McBannerProps) {
    const reduced = useReducedMotion();
    const shown = banner.layers.slice(0, visibleLayers ?? banner.layers.length);

    return (
        <div
            data-slot="mc-banner"
            role="img"
            aria-label={`Banner: ${banner.base.replace("_", " ")} with ${shown.map((layer) => layer.pattern.replace(/_/g, " ")).join(", ")}`}
            className={cn("relative overflow-hidden", className)}
            style={{ width, height: width * 2, ...style }}
            {...props}
        >
            <div className="absolute inset-0" style={{ backgroundColor: dyeHex(banner.base), ...maskStyle(BANNER_BASE) }} />
            {shown.map((layer, index) => {
                const src = bannerPattern(layer.pattern);
                if (!src) return null;
                const layerStyle = { backgroundColor: dyeHex(layer.color), ...maskStyle(src) };
                return animated && !reduced ? (
                    <motion.div
                        key={`${index}-${layer.pattern}`}
                        className="absolute inset-0"
                        style={layerStyle}
                        initial={{ opacity: 0, y: -width * 0.25, scaleY: 1.1 }}
                        animate={{ opacity: 1, y: 0, scaleY: 1 }}
                        transition={{ type: "spring", stiffness: 380, damping: 24 }}
                    />
                ) : (
                    <div key={`${index}-${layer.pattern}`} className="absolute inset-0" style={layerStyle} />
                );
            })}
            {/* The base texture's own shading, multiplied over the colours. */}
            <img
                src={BANNER_BASE}
                alt=""
                aria-hidden
                draggable={false}
                className="pointer-events-none absolute inset-0 size-full mix-blend-multiply [image-rendering:pixelated]"
            />
        </div>
    );
}

export { McBanner };
