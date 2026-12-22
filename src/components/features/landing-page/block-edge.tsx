import { cn } from "@/lib/utils.ts";

/** Column heights of the skyline, in blocks. It repeats across the screen. */
const HEIGHTS = [1, 1, 2, 3, 3, 4, 3, 2, 2, 1, 2, 2, 3, 2, 1, 1, 1, 2, 4, 4, 3, 2, 1, 1];
const TALLEST = Math.max(...HEIGHTS);

const outline = HEIGHTS.map((height, x) => `M${x} ${TALLEST - height}h1v${height}h-1z`).join("");
const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${HEIGHTS.length} ${TALLEST}' shape-rendering='crispEdges'><path d='${outline}'/></svg>`)}")`;

interface BlockEdgeProps {
    side: "top" | "bottom";
    className?: string;
    /** The material it is made of. */
    style?: React.CSSProperties;
}

/** A stepped edge, like a hill made of blocks, where one part of the page ends on top of the town. */
function BlockEdge({ side, className, style }: BlockEdgeProps) {
    const size = `${HEIGHTS.length * 28}px ${TALLEST * 28}px`;
    return (
        <div
            aria-hidden
            data-slot="block-edge"
            className={cn("pointer-events-none absolute inset-x-0 z-10", side === "top" ? "bottom-[calc(100%-1px)]" : "top-[calc(100%-1px)] -scale-y-100", className)}
            style={{ ...style, height: TALLEST * 28, maskImage: mask, WebkitMaskImage: mask, maskSize: size, WebkitMaskSize: size, maskRepeat: "repeat-x", WebkitMaskRepeat: "repeat-x" }}
        />
    );
}

export { BlockEdge };
