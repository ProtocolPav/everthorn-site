import dirt from "@/components/features/landing-page/scripts/tiles/dirt.png";
import planks from "@/components/features/landing-page/scripts/tiles/planks_spruce.png";

function material(tile: string, size: number, shade: string): React.CSSProperties {
    return {
        backgroundImage: `linear-gradient(${shade}, ${shade}), url(${tile})`,
        backgroundSize: `auto, ${size}px ${size}px`,
        imageRendering: "pixelated",
    };
}

/** The dirt behind the game's menus, dark enough to read white text on. */
export const DIRT = material(dirt, 64, "rgba(18,9,20,0.6)");
/** A table to put postcards on. */
export const PLANKS = material(planks, 96, "rgba(20,10,24,0.42)");
