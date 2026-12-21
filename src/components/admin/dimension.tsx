import { cn } from "@/lib/utils.ts";
import { dimensionLabel } from "@/lib/dimensions.ts";

/** The block the live map uses for each dimension's layer. */
const DIMENSION_BLOCK: Record<string, string> = {
    "minecraft:overworld": "/map/ui/grass_block.png",
    "minecraft:nether": "/map/ui/netherrack.png",
    "minecraft:the_end": "/map/ui/endstone.png",
};

/** A dimension as the map draws it: grass block, netherrack or end stone. */
function DimensionIcon({ dimension, className }: { dimension: string; className?: string }) {
    const src = DIMENSION_BLOCK[dimension] ?? DIMENSION_BLOCK["minecraft:overworld"];
    return <img src={src} alt="" aria-hidden="true" data-slot="dimension-icon" className={cn("size-4 shrink-0", className)} />;
}

/** Icon and name, e.g. in a card footer or a row's meta line. */
function DimensionName({ dimension, className }: { dimension: string; className?: string }) {
    return (
        <span data-slot="dimension-name" className={cn("inline-flex items-center gap-1.5", className)}>
            <DimensionIcon dimension={dimension} />
            {dimensionLabel(dimension)}
        </span>
    );
}

export { DimensionIcon, DimensionName };
