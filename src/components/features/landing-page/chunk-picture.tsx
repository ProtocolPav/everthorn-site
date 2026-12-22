import { useEffect, useRef, useState } from "react";

import { loadInChunks } from "@/components/features/landing-page/lib/chunk-loader.ts";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";
import { cn } from "@/lib/utils.ts";

interface ChunkPictureProps extends React.ComponentProps<"div"> {
    src: string;
    alt: string;
    /** Nothing is downloaded before this is true. */
    active: boolean;
}

/** A picture that fills its box. A new one loads in over the old one like chunks of the world. */
function ChunkPicture({ src, alt, active, className, ...props }: ChunkPictureProps) {
    const still = useReducedMotion();
    const canvas = useRef<HTMLCanvasElement>(null);
    const [settled, setSettled] = useState<string | null>(null);

    useEffect(() => {
        const over = canvas.current;
        if (!active || !over || src === settled) return;
        let stop = () => {};
        let left = false;
        const next = new Image();
        next.src = src;
        next.decode().then(
            () => {
                if (left) return;
                if (still) {
                    setSettled(src);
                    return;
                }
                const sharpness = Math.min(window.devicePixelRatio, 1.5);
                const [width, height] = [Math.round(over.clientWidth * sharpness), Math.round(over.clientHeight * sharpness)];
                // Setting the size clears the canvas, so a picture that was half loaded stays when the size is the same.
                if (over.width !== width) over.width = width;
                if (over.height !== height) over.height = height;
                stop = loadInChunks(over, next, () => setSettled(src));
            },
            () => !left && setSettled(src),
        );
        return () => {
            left = true;
            stop();
        };
    }, [src, settled, active, still]);

    return (
        <div data-slot="chunk-picture" role="img" aria-label={alt} className={cn("overflow-hidden bg-[#17131f]", className)} {...props}>
            {settled ? (
                <img
                    src={settled}
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                    // The canvas shows the same picture until this one is painted.
                    onLoad={() => settled === src && canvas.current?.getContext("2d")?.clearRect(0, 0, canvas.current.width, canvas.current.height)}
                />
            ) : null}
            <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        </div>
    );
}

export { ChunkPicture };
