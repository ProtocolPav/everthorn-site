import React from "react";

import { createParchment, type ParchmentSpot } from "@/components/features/map/lib/parchment.ts";
import { cn } from "@/lib/utils";

/** Drawn in blocks of this many pixels, like the map's own pixels. */
const BLOCK = 2;
const CHANGE_MS = 450;
/** Written to the canvas as whole pixels, in the order alpha, blue, green, red. */
const PAPER = 0xff9ed0ec;
const EDGE = 0xff3a6c96;
/** How much of the edge is drawn darker, like the rim of old paper. */
const EDGE_WIDTH = 0.07;

interface ParchmentProps {
    width: number;
    height: number;
    /** Where each pin stands, how wide its name is, and whether it's hidden. */
    spots: (ParchmentSpot & { hidden: boolean })[];
    /** The map below is mostly dark, so it needs more paper for the names to read. */
    darkGround: boolean;
}

/** Draws the parchment for how hidden each pin is (0 to 1). */
function createPainter(width: number, height: number, spots: ParchmentSpot[]) {
    const [columns, rows] = [Math.ceil(width / BLOCK), Math.ceil(height / BLOCK)];
    const parchment = createParchment({ columns, rows, block: BLOCK }, spots);
    const image = new ImageData(columns, rows);
    const pixels = new Uint32Array(image.data.buffer);

    return (canvases: (HTMLCanvasElement | null)[], hidden: number[]) => {
        const amounts = parchment(hidden);
        for (let i = 0; i < pixels.length; i++) pixels[i] = amounts[i] <= 0 ? 0 : amounts[i] < EDGE_WIDTH ? EDGE : PAPER;
        for (const canvas of canvases) {
            if (!canvas) continue;
            if (canvas.width !== columns || canvas.height !== rows) Object.assign(canvas, { width: columns, height: rows });
            canvas.getContext("2d")?.putImageData(image, 0, 0);
        }
    };
}

/** The last painter, kept for the next time the panel opens: making one is the slow part. */
let lastPainter: { key: string; paint: ReturnType<typeof createPainter> } | undefined;

function painterFor(width: number, height: number, spots: ParchmentSpot[]) {
    const key = JSON.stringify([width, height, spots.map(({ x, y, nameWidth }) => [x, y, nameWidth])]);
    if (lastPainter?.key !== key) lastPainter = { key, paint: createPainter(width, height, spots) };
    return lastPainter.paint;
}

/** Turns the map below it into an old parchment map around the hidden pins. Needs an `isolate` parent. */
export function Parchment({ width, height, spots, darkGround }: ParchmentProps) {
    const tint = React.useRef<HTMLCanvasElement>(null);
    const paper = React.useRef<HTMLCanvasElement>(null);
    /** How hidden each pin looks right now, on its way to 0 or 1. */
    const amounts = React.useRef<number[]>([]);
    const target = JSON.stringify(spots);

    React.useEffect(() => {
        if (width === 0) return;
        const targets = JSON.parse(target) as ParchmentProps["spots"];
        const paint = painterFor(width, height, targets);
        const goals = targets.map(({ hidden }) => Number(hidden));
        const from = goals.map((goal, index) => amounts.current[index] ?? goal);
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || goals.every((goal, index) => goal === from[index]);
        const start = performance.now();
        let frame = 0;

        const step = (now: number) => {
            const time = still ? 1 : Math.min(Math.max(now - start, 0) / CHANGE_MS, 1);
            const eased = 1 - (1 - time) ** 2;
            amounts.current = goals.map((goal, index) => from[index] + (goal - from[index]) * eased);
            paint([tint.current, paper.current], amounts.current);
            if (time < 1) frame = requestAnimationFrame(step);
        };
        step(start);
        return () => cancelAnimationFrame(frame);
    }, [target, width, height]);

    return (
        <>
            {/* Rounded themselves: browsers don't always clip a blended layer to its parent's corners */}
            {/* First the map takes on most of the paper's colour, a hint of its own stays; then it's lightened like faded ink */}
            <canvas ref={tint} aria-hidden className="absolute inset-0 size-full rounded-[inherit] opacity-80 mix-blend-color [image-rendering:pixelated]" />
            <canvas ref={paper} aria-hidden className={cn("absolute inset-0 size-full rounded-[inherit] [image-rendering:pixelated]", darkGround ? "opacity-70" : "opacity-50")} />
        </>
    );
}
