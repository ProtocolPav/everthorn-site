import type { PixelPicture } from "@/components/features/landing-page/config/recipe.ts";

interface PixelArtProps extends React.ComponentProps<"svg"> {
    picture: PixelPicture;
}

/** Draws a picture that is written down as text, sharp at any size. */
function PixelArt({ picture: { rows, palette }, ...props }: PixelArtProps) {
    return (
        <svg data-slot="pixel-art" aria-hidden viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" {...props}>
            {Object.entries(palette).map(([letter, colour]) => (
                <path
                    key={letter}
                    fill={colour}
                    d={rows.flatMap((row, y) => [...row].map((pixel, x) => (pixel === letter ? `M${x} ${y}h1v1h-1z` : ""))).join("")}
                />
            ))}
        </svg>
    );
}

export { PixelArt };
