import { NAME_FILLS } from "@/components/features/map/lib/land-shapes.ts";
import { ease } from "@/components/features/map/lib/noise.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";

export const NAME_FONT = "'Minecraft Ten', sans-serif";

/** Which region names are special right now. The groups keep this up to date, and the land reads it while drawing. */
export interface RegionNames {
    /** Ids of the regions whose pins are gathered in their name. */
    gathered: Set<string>;
    /** Ids of the regions whose name is left out, because there's no room for it. */
    crowded: Set<string>;
}

/** A name is a solid label from afar, and larger and fainter up close. */
const FROM_AFAR = { largest: 34, opacity: 0.95 };
const UP_CLOSE = { largest: 48, opacity: 0.6 };
/** The change happens while the name's room grows from the first to the second, in px. */
const GROWS = [220, 900];
/** Every name fades away between these sizes of a block on the screen, in px: by then you're looking at places. */
const FADES = [0.8, 1.27];
/** Too small to read, so it's left out. */
const SMALLEST = 9;
/** When a region's pins are gathered in its name, it has to be readable. */
const SMALLEST_GATHERED = 12;

export interface NameLayout {
    size: number;
    opacity: number;
    width: number;
    /** The middle of each letter, from the middle of the name. */
    letters: { letter: string; x: number; width: number }[];
}

const between = ([from, to]: number[], value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/**
 * Lays a name out in a stretch of `blocks`, with blocks of `scale` px. Null when it isn't drawn.
 * `widthOf` is how wide a letter is at a size of 1.
 */
export function layOutName(
    name: string,
    blocks: number,
    scale: number,
    isGathered: boolean,
    widthOf: (letter: string) => number,
): NameLayout | null {
    const room = blocks * scale;
    const growth = ease(between(GROWS, room));
    const mix = (key: "largest" | "opacity") => FROM_AFAR[key] + (UP_CLOSE[key] - FROM_AFAR[key]) * growth;
    const widths = [...name].map(widthOf);
    const natural = widths.reduce((sum, width) => sum + width, 0);
    const fitting = Math.min((room * NAME_FILLS) / natural, mix("largest"));
    const size = isGathered ? Math.max(fitting, SMALLEST_GATHERED) : fitting;
    const opacity = mix("opacity") * (1 - between(FADES, scale));
    if (size < SMALLEST || opacity === 0) return null;

    let left = (-natural * size) / 2;
    const letters = [...name].map((letter, i) => {
        const width = widths[i] * size;
        const x = left + width / 2;
        left += width;
        return { letter, x, width };
    });
    return { size, opacity, width: natural * size, letters };
}

let isFontLoaded = false;

/** `document.fonts.check` can't tell: it says yes to a font it hasn't heard of yet. */
export function hasNameFont(): boolean {
    isFontLoaded ||= [...document.fonts].some((face) => face.family.includes("Minecraft Ten") && face.status === "loaded");
    return isFontLoaded;
}

let measuring: CanvasRenderingContext2D | null = null;
/** Remembered once the font has loaded: names are laid out on every frame of a zoom. */
const letterWidths = new Map<string, number>();

function widthOfLetter(letter: string): number {
    const known = letterWidths.get(letter);
    if (known !== undefined) return known;
    measuring ??= document.createElement("canvas").getContext("2d");
    if (!measuring) return 1;
    measuring.font = `10px ${NAME_FONT}`;
    const width = measuring.measureText(letter).width / 10;
    if (hasNameFont()) letterWidths.set(letter, width);
    return width;
}

/** Lays a name out with the real width of its letters. Null on the server too, which draws no map. */
export function measureName(name: string, blocks: number, scale: number, isGathered: boolean): NameLayout | null {
    return typeof document === "undefined" ? null : layOutName(name, blocks, scale, isGathered, widthOfLetter);
}

/** Space between two names, in px. */
const APART = 4;
const BLOCK_HALF = 16;

/**
 * The regions whose name would run into the name of a larger region, or under a group of pins.
 * `sizeOf` is how wide and high a name is, in px.
 */
export function crowdedNames(
    regions: RegionShape[],
    blocks: number[][],
    resolution: number,
    sizeOf: (shape: RegionShape) => { width: number; height: number },
): Set<string> {
    const crowded = new Set<string>();
    const taken = blocks.map(([x, z]) => ({ x: x / resolution, y: z / resolution, halfWidth: BLOCK_HALF, halfHeight: BLOCK_HALF }));
    for (const shape of [...regions].sort((a, b) => b.name.width - a.name.width)) {
        const { width, height } = sizeOf(shape);
        const box = { x: shape.name.x / resolution, y: shape.name.z / resolution, halfWidth: width / 2, halfHeight: height / 2 };
        const collides = taken.some(
            (other) =>
                Math.abs(other.x - box.x) < other.halfWidth + box.halfWidth + APART &&
                Math.abs(other.y - box.y) < other.halfHeight + box.halfHeight,
        );
        if (collides) crowded.add(shape.region.id);
        else taken.push(box);
    }
    return crowded;
}
