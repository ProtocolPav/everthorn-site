import { ATLAS_COLUMNS, TILE_NAMES, tileLayer, type BlockTiles, type TileName } from "@/components/features/landing-page/config/town-tiles.ts";
import { cn } from "@/lib/utils.ts";

const ROWS = Math.ceil(TILE_NAMES.length / ATLAS_COLUMNS);

/** One tile of the town's texture as a CSS background, at any size. */
function tileBackground(name: TileName): React.CSSProperties {
    const layer = tileLayer(name);
    return {
        backgroundImage: "url(/landing/town-tiles.png)",
        backgroundSize: `${ATLAS_COLUMNS * 100}% ${ROWS * 100}%`,
        backgroundPosition: `${((layer % ATLAS_COLUMNS) / (ATLAS_COLUMNS - 1)) * 100}% ${(Math.floor(layer / ATLAS_COLUMNS) / (ROWS - 1)) * 100}%`,
        imageRendering: "pixelated",
    };
}

interface BlockIconProps {
    block: BlockTiles;
    /** The width of the icon, in pixels. */
    size?: number;
    className?: string;
}

/** A block the way the inventory shows it: from above, with a light and a dark side. */
function BlockIcon({ block, size = 28, className }: BlockIconProps) {
    const box = { width: size, height: size };
    if (block.flat) return <span aria-hidden data-slot="block-icon" className={cn("block", className)} style={{ ...tileBackground(block.top), ...box }} />;

    const edge = Math.round(size * 0.64);
    const out = `translateZ(${edge / 2}px)`;
    const face = { width: edge, height: edge, marginTop: -edge / 2, marginLeft: -edge / 2 };
    return (
        <span
            aria-hidden
            data-slot="block-icon"
            className={cn("relative block [transform-style:preserve-3d]", className)}
            style={{ ...box, transform: "rotateX(-30deg) rotateY(45deg)" }}
        >
            <span className="absolute top-1/2 left-1/2" style={{ ...face, ...tileBackground(block.top), transform: `rotateX(90deg) ${out}` }} />
            <span className="absolute top-1/2 left-1/2 brightness-[0.82]" style={{ ...face, ...tileBackground(block.side), transform: out }} />
            <span className="absolute top-1/2 left-1/2 brightness-[0.6]" style={{ ...face, ...tileBackground(block.shade ?? block.side), transform: `rotateY(-90deg) ${out}` }} />
        </span>
    );
}

export { BlockIcon };
