import { useLayoutEffect, useRef, useState } from "react";

/**
 * The smallest screen the slides are laid out for. Shorter or narrower frames
 * (Safari with its toolbars, a short laptop window) shrink the whole slide
 * instead of letting its parts run into each other.
 */
const DESIGN_HEIGHT = 780;
const DESIGN_WIDTH = 360;

interface Fit {
    width: number;
    height: number;
    scale: number;
}

function fitFor(width: number, height: number): Fit {
    const scale = Math.min(1, height / DESIGN_HEIGHT, width / DESIGN_WIDTH);
    return { width: width / scale, height: height / scale, scale };
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

/**
 * Fills its parent. When the parent is smaller than the design size, lays the
 * children out at the design size and scales them down to fit.
 */
function FitStage({ children }: { children: React.ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<Fit | null>(null);

    useIsomorphicLayoutEffect(() => {
        const element = box.current;
        if (!element) return;
        const measure = () => {
            const { width, height } = element.getBoundingClientRect();
            if (width > 0 && height > 0) setFit(fitFor(width, height));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const scaled = fit !== null && fit.scale < 1;
    return (
        <div ref={box} data-slot="rollback-fit" className="absolute inset-0 overflow-hidden">
            {/* A size container, so slides can size things in cqh/cqw of the stage rather than the window. */}
            <div
                className="absolute top-0 left-0 [container-type:size]"
                style={
                    scaled
                        ? { width: fit.width, height: fit.height, transform: `scale(${fit.scale})`, transformOrigin: "0 0" }
                        : { width: "100%", height: "100%" }
                }
            >
                {children}
            </div>
        </div>
    );
}

export { FitStage };
