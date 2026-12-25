import * as React from "react";
import { useReducedMotion } from "motion/react";

import { createGarden, type Garden as GardenScene } from "./garden-scene";

interface GardenProps {
    footerRef: React.RefObject<HTMLElement | null>;
    /** Changes when the text in the footer does, so the vines can grow around the new words. */
    contentKey: string;
    /** Opens every flower in a wave each time it becomes true. */
    isCelebrating: boolean;
}

/** The overgrown pixel garden behind the footer, and the room it needs under the text. */
export function Garden({ footerRef, contentKey, isCelebrating }: GardenProps) {
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const groundRef = React.useRef<HTMLDivElement>(null);
    const sceneRef = React.useRef<GardenScene | null>(null);
    const isStill = useReducedMotion() ?? false;

    React.useEffect(() => {
        if (!footerRef.current || !canvasRef.current || !groundRef.current) return;
        const scene = createGarden({
            footer: footerRef.current,
            canvas: canvasRef.current,
            ground: groundRef.current,
            isStill,
        });
        sceneRef.current = scene;
        return () => {
            scene.destroy();
            sceneRef.current = null;
        };
    }, [footerRef, isStill]);

    React.useEffect(() => sceneRef.current?.replant(), [contentKey]);

    React.useEffect(() => {
        if (isCelebrating) sceneRef.current?.bloomAll();
    }, [isCelebrating]);

    return (
        <>
            <canvas
                ref={canvasRef}
                aria-hidden
                data-slot="garden"
                className="pointer-events-none absolute bottom-0 left-0 -z-10 max-w-none [image-rendering:pixelated]"
            />
            <div ref={groundRef} className="h-24 md:h-26" />
        </>
    );
}
