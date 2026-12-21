import { cn } from "@/lib/utils.ts";

/** The nug, Everthorn's currency, as 4 × 6 pixels: [x, y, colour]. */
const PIXELS: [number, number, string][] = [
    [1, 0, "#BF7335"], [2, 0, "#E3953F"],
    [1, 1, "#E3953F"], [2, 1, "#E3953F"], [3, 1, "#BF7335"],
    [0, 2, "#9B4435"], [1, 2, "#BF7335"], [2, 2, "#FFCE7E"], [3, 2, "#BF7335"],
    [0, 3, "#BF7335"], [1, 3, "#FFCE7E"], [2, 3, "#7F2C23"], [3, 3, "#9B4435"],
    [0, 4, "#7F2C23"], [1, 4, "#9B4435"], [2, 4, "#7F2C23"], [3, 4, "#5B1A21"],
    [1, 5, "#5B1A21"], [2, 5, "#7F2C23"],
];

interface NugIconProps extends React.ComponentProps<"svg"> {
    /** Height in pixels; the width follows at 4:6. Defaults to 1em, like an icon font. */
    size?: number | string;
}

/**
 * The nug, drawn pixel for pixel so it stays crisp at any size. Use it
 * wherever a balance or a nug reward is shown, in place of a coin icon.
 */
function NugIcon({ size = "1em", className, ...props }: NugIconProps) {
    return (
        <svg
            viewBox="0 0 4 6"
            height={size}
            width={typeof size === "number" ? (size * 4) / 6 : undefined}
            shapeRendering="crispEdges"
            aria-hidden="true"
            data-slot="nug-icon"
            className={cn("inline-block shrink-0", typeof size === "string" && "w-auto", className)}
            {...props}
        >
            {PIXELS.map(([x, y, fill]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
            ))}
        </svg>
    );
}

export { NugIcon };
