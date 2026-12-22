import React from "react";

import { parchmentAt, roughness, type ParchmentSpot } from "@/components/features/map/lib/parchment.ts";
import { cn } from "@/lib/utils";

/** Drawn in blocks of this many pixels, like the map's own pixels. */
const BLOCK = 2;
const CHANGE_MS = 450;
const PAPER = [236, 208, 158];
const EDGE = [150, 108, 58];
/** How much of the edge is drawn darker, like the rim of old paper. */
const EDGE_WIDTH = 0.07;

interface ParchmentProps {
    width: number;
    height: number;
    /** Where each pin stands, how wide its name is, and whether it's hidden. */
    spots: (Omit<ParchmentSpot, "hidden"> & { hidden: boolean })[];
    /** The map below is mostly dark, so it needs more paper for the names to read. */
    darkGround: boolean;
}

const gridOf = (width: number, height: number) => [Math.ceil(width / BLOCK), Math.ceil(height / BLOCK)];

/** The roughness of every block for every pin. Slow to work out, but it only changes with the size. */
function roughGround(width: number, height: number, pins: number) {
    const [columns, rows] = gridOf(width, height);
    return Float32Array.from({ length: columns * rows * pins }, (_, i) => {
        const block = Math.floor(i / pins);
        return roughness((block % columns) * BLOCK, Math.floor(block / columns) * BLOCK, i % pins);
    });
}

function draw(canvases: (HTMLCanvasElement | null)[], spots: ParchmentSpot[], rough: Float32Array, width: number, height: number) {
    const [columns, rows] = gridOf(width, height);
    const image = new ImageData(columns, rows);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const amount = parchmentAt(column * BLOCK, row * BLOCK, spots, rough, (row * columns + column) * spots.length);
            if (amount > 0) image.data.set([...(amount < EDGE_WIDTH ? EDGE : PAPER), 255], (row * columns + column) * 4);
        }
    }
    for (const canvas of canvases) {
        if (!canvas) continue;
        if (canvas.width !== columns || canvas.height !== rows) Object.assign(canvas, { width: columns, height: rows });
        canvas.getContext("2d")?.putImageData(image, 0, 0);
    }
}

/** Turns the map below it into an old parchment map around the hidden pins. Needs an `isolate` parent. */
export function Parchment({ width, height, spots, darkGround }: ParchmentProps) {
    const tint = React.useRef<HTMLCanvasElement>(null);
    const paper = React.useRef<HTMLCanvasElement>(null);
    /** How hidden each pin looks right now, on its way to 0 or 1. */
    const amounts = React.useRef<number[]>([]);
    const target = JSON.stringify(spots);
    const rough = React.useMemo(() => roughGround(width, height, spots.length), [width, height, spots.length]);

    React.useEffect(() => {
        if (width === 0) return;
        const goals = (JSON.parse(target) as ParchmentProps["spots"]).map((spot) => ({ ...spot, hidden: Number(spot.hidden) }));
        const from = goals.map(({ hidden }, index) => amounts.current[index] ?? hidden);
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || goals.every(({ hidden }, index) => hidden === from[index]);
        const start = performance.now();
        let frame = 0;

        const step = (now: number) => {
            const time = still ? 1 : Math.min(Math.max(now - start, 0) / CHANGE_MS, 1);
            const eased = 1 - (1 - time) ** 2;
            amounts.current = goals.map(({ hidden }, index) => from[index] + (hidden - from[index]) * eased);
            draw(
                [tint.current, paper.current],
                goals.map((spot, index) => ({ ...spot, hidden: amounts.current[index] })),
                rough,
                width,
                height,
            );
            if (time < 1) frame = requestAnimationFrame(step);
        };
        step(start);
        return () => cancelAnimationFrame(frame);
    }, [target, rough, width, height]);

    return (
        <>
            {/* Rounded themselves: browsers don't always clip a blended layer to its parent's corners */}
            {/* First the map takes on most of the paper's colour, a hint of its own stays; then it's lightened like faded ink */}
            <canvas ref={tint} aria-hidden className="absolute inset-0 size-full rounded-[inherit] opacity-80 mix-blend-color [image-rendering:pixelated]" />
            <canvas ref={paper} aria-hidden className={cn("absolute inset-0 size-full rounded-[inherit] [image-rendering:pixelated]", darkGround ? "opacity-70" : "opacity-50")} />
        </>
    );
}
