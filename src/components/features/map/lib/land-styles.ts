import { Icon, Style } from "ol/style";

import { NAME_FONT, hasNameFont, measureName, type NameLayout, type RegionNames } from "@/components/features/map/lib/region-names.ts";
import { scaleRegion, type RegionScale } from "@/components/features/map/lib/region-scale.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";
import type { Corner, Region, RegionStyle } from "@/components/features/map/types";

/** How a layer of land looks right now. It changes while it's drawn in or fades away. */
export interface LandLook {
    /** How much of the lines is drawn, 0 to 1. */
    drawn: number;
    /** It's being pointed at in the control bar. */
    pointedOut: boolean;
    /** Where a block is on the canvas right now, in canvas px. Set before every frame. */
    toCanvas?: (spot: number[]) => number[];
    /** Draws the layer again on the next frame. */
    redraw?: () => void;
}

type Line = number[][];

/** Bands of colour along the inside of a border, as wide as this in pixels. The border is in the middle of each. */
const INNER_GLOW = [
    { width: 40, opacity: 0.1 },
    { width: 22, opacity: 0.12 },
    { width: 10, opacity: 0.2 },
];

function lengthOf(line: Line) {
    return line.reduce((sum, [x, y], i) => (i === 0 ? 0 : sum + Math.hypot(x - line[i - 1][0], y - line[i - 1][1])), 0);
}

function trace(context: CanvasRenderingContext2D, lines: Line[]) {
    context.beginPath();
    for (const line of lines) {
        for (const [i, [x, y]] of line.entries()) {
            if (i === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        }
    }
}

const targets = new Map<string, Style>();

/** Something to click where a region's name is. The name itself is drawn with the land, so it never moves or jumps. */
export function regionNameTarget(shape: RegionShape, resolution: number): Style | undefined {
    const layout = measureName(shape, 1 / resolution, true);
    if (!layout) return undefined;
    const [width, height] = [Math.ceil(layout.width) + 8, Math.ceil(layout.size) + 12];
    const key = `${width}:${height}`;
    let target = targets.get(key);
    if (!target) {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [width, height];
        const context = canvas.getContext("2d");
        if (context) {
            // Too faint to see, but OpenLayers only finds what has some colour
            context.fillStyle = "rgba(0, 0, 0, 0.02)";
            context.fillRect(0, 0, width, height);
        }
        target = new Style({ image: new Icon({ img: canvas, anchor: [0.5, 0.5] }) });
        targets.set(key, target);
    }
    return target;
}

/** The sizes letters are drawn at, in device px. In between, the next larger one is scaled down. */
const LETTER_SIZES = [16, 32, 64, 128, 256];
/** Space around a letter in its picture, for its size: the shadow needs some. */
const LETTER_MARGIN = 0.25;
const letterPictures = new Map<string, HTMLCanvasElement>();

/** A white letter with its soft shadow. Scaling a picture is much lighter than drawing text at a new size every frame. */
function letterPicture(letter: string, size: number): HTMLCanvasElement {
    const key = `${letter}:${size}`;
    const known = letterPictures.get(key);
    if (known) return known;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.ceil(size * (1 + LETTER_MARGIN * 2));
    const context = canvas.getContext("2d");
    if (context) {
        const middle = canvas.width / 2;
        context.font = `${size}px ${NAME_FONT}`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "rgba(0, 0, 0, 0.5)";
        context.fillText(letter, middle + size / 12, middle + size / 12);
        context.fillStyle = "white";
        context.fillText(letter, middle, middle);
    }
    // Before the font has loaded it's the wrong letter
    if (hasNameFont()) letterPictures.set(key, canvas);
    return canvas;
}

/** A region's name: a clear label from afar, and larger and fainter up close. */
function drawName(context: CanvasRenderingContext2D, { size, opacity, letters }: NameLayout, x: number, y: number, ratio: number) {
    const pictureSize = LETTER_SIZES.find((option) => option >= size * ratio) ?? LETTER_SIZES[LETTER_SIZES.length - 1];
    context.globalAlpha *= opacity;
    for (const { letter, x: along } of letters) {
        if (letter === " ") continue;
        const picture = letterPicture(letter, pictureSize);
        const width = (picture.width * size * ratio) / pictureSize;
        context.drawImage(picture, x + along * ratio - width / 2, y - width / 2, width, width);
    }
}

const NAME_FADE_MS = 180;

/** Fades a name in and out as there's room for it or not. Returns how visible it is now. */
function createFade(look: LandLook) {
    let value: number | undefined;
    let last = 0;
    return (isShown: boolean) => {
        const target = isShown ? 1 : 0;
        const now = performance.now();
        // The first time there's nothing to fade from
        value ??= target;
        if (value !== target) {
            const step = Math.min(32, now - last) / NAME_FADE_MS;
            value = isShown ? Math.min(1, value + step) : Math.max(0, value - step);
            look.redraw?.();
        }
        last = now;
        return value;
    };
}

function boxOf(lines: Line[]) {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of lines.flat()) {
        [left, right] = [Math.min(left, x), Math.max(right, x)];
        [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
    }
    return { left, top, width: right - left, height: bottom - top };
}

function isOffScreen({ left, top, width, height }: ReturnType<typeof boxOf>, { canvas }: CanvasRenderingContext2D) {
    return left > canvas.width || top > canvas.height || left + width < 0 || top + height < 0;
}

/** Stripes and dashes, in px. */
const STRIPE = { width: 5, every: 16, opacity: 0.3 };
const DASH = [10, 7];
const PLAIN_OPACITY = 0.22;
/** Dots in a fill, in px. */
const DOT = { radius: 2.5, every: 14, opacity: 0.45 };

/** The part of a box that's on screen. */
function onScreen({ left, top, width, height }: ReturnType<typeof boxOf>, { canvas }: CanvasRenderingContext2D) {
    return { left: Math.max(0, left), top: Math.max(0, top), right: Math.min(canvas.width, left + width), bottom: Math.min(canvas.height, top + height) };
}

/** Diagonal stripes across a box, or the other way for `isBack`. They stay where they are on the land while the map moves. */
function drawStripes(context: CanvasRenderingContext2D, box: ReturnType<typeof boxOf>, [anchorX, anchorY]: number[], ratio: number, isBack = false) {
    const { left, top, right, bottom } = onScreen(box, context);
    // They're the lines where x + y is the anchor's, plus a whole number of steps. A diagonal step is longer
    const step = STRIPE.every * Math.SQRT2 * ratio;
    // The other way is the same in a mirror
    const flip = (x: number) => (isBack ? left + right - x : x);
    const anchor = flip(anchorX) + anchorY;
    context.beginPath();
    for (let sum = anchor + Math.ceil((left + top - anchor) / step) * step; sum < right + bottom; sum += step) {
        context.moveTo(flip(sum - top), top);
        context.lineTo(flip(sum - bottom), bottom);
    }
    context.lineWidth = STRIPE.width * ratio;
    context.stroke();
}

/** Rows of dots across a box, every other row half a step along. They stay where they are on the land too. */
function drawDots(context: CanvasRenderingContext2D, box: ReturnType<typeof boxOf>, [anchorX, anchorY]: number[], ratio: number) {
    const { left, top, right, bottom } = onScreen(box, context);
    const step = DOT.every * ratio;
    const radius = DOT.radius * ratio;
    context.beginPath();
    for (let row = Math.floor((top - anchorY) / step); anchorY + row * step < bottom + radius; row++) {
        const y = anchorY + row * step;
        const start = anchorX + (row % 2 === 0 ? 0 : step / 2);
        for (let x = start + Math.floor((left - start) / step) * step; x < right + radius; x += step) {
            context.moveTo(x + radius, y);
            context.arc(x, y, radius, 0, Math.PI * 2);
        }
    }
    context.fill();
}

function drawFill(
    context: CanvasRenderingContext2D,
    lines: Line[],
    { fill }: RegionStyle,
    { box, anchor, strength, ratio }: { box: ReturnType<typeof boxOf>; anchor: number[]; strength: number; ratio: number },
) {
    const fade = context.globalAlpha;
    const setOpacity = (opacity: number) => {
        context.globalAlpha = Math.min(1, opacity * strength) * fade;
    };
    context.save();
    trace(context, lines);
    // Leaves the holes out
    context.clip("evenodd");
    if (fill !== "edge") {
        setOpacity(fill === "plain" ? PLAIN_OPACITY : 0.1);
        context.fillRect(box.left, box.top, box.width, box.height);
    }
    if (fill === "striped" || fill === "crossed") {
        setOpacity(STRIPE.opacity);
        drawStripes(context, box, anchor, ratio);
        if (fill === "crossed") drawStripes(context, box, anchor, ratio, true);
    }
    if (fill === "dotted") {
        setOpacity(DOT.opacity);
        drawDots(context, box, anchor, ratio);
    }
    if (fill === "glow" || fill === "edge") {
        for (const band of INNER_GLOW) {
            setOpacity(band.opacity);
            context.lineWidth = band.width * ratio;
            trace(context, lines);
            context.stroke();
        }
    }
    context.restore();
}

/** The dashes of a line this wide, in px, or `null` for one without gaps. */
function dashOf(line: RegionStyle["line"], width: number, size: number): number[] | null {
    if (line === "dashed") return DASH.map((length) => length * size);
    // With round ends, a dash without any length is a dot
    return line === "dotted" ? [0, width * 2.5] : null;
}

/** How dark the edge along a border is, and how much of that is left on a small region. */
const EDGE_OPACITY = 0.35;
const SMALL_EDGE = 0.4;

/** Draws the border on the land itself, so that it never covers a neighbour's. */
function drawBorder(
    context: CanvasRenderingContext2D,
    lines: Line[],
    { style, color, outlines, look, scale, ratio }: { style: RegionStyle; color: string; outlines: Corner[][]; look: LandLook; scale: RegionScale; ratio: number },
) {
    const width = style.width * scale.size;
    const dash = look.drawn === 1 ? dashOf(style.line, width, scale.size) : null;
    // OpenLayers leaves out corners that are off screen, which would make the dashes run along the border
    const { toCanvas } = look;
    const whole = dash && toCanvas ? outlines.map((outline) => [...outline, outline[0]].map(toCanvas)) : lines;
    const fade = context.globalAlpha;
    const stroke = (strokeColor: string, strokeWidth: number, opacity: number) => {
        context.strokeStyle = strokeColor;
        context.lineWidth = strokeWidth * ratio;
        context.globalAlpha = opacity * fade;
        for (const line of whole) {
            if (look.drawn < 1) {
                const length = lengthOf(line);
                context.setLineDash([length * look.drawn, length]);
            }
            trace(context, [line]);
            context.stroke();
        }
    };

    context.save();
    if (dash) context.setLineDash(dash.map((length) => length * ratio));
    const line = style.line_color ?? color;
    if (style.line === "dotted") {
        // Half a dot isn't a dot, so these stay in the middle
        context.lineCap = "round";
        stroke("black", width + 2 * scale.size, EDGE_OPACITY * scale.growth);
        stroke(line, width, 1);
    } else {
        // Only the inner half of a line is on the land, so they're all twice as wide
        const across = style.line === "double" ? width * 3 : width;
        const edge = (across + scale.size) * 2;
        // A large region also has a dark edge on the outside
        stroke("black", 2 * scale.size, EDGE_OPACITY * scale.growth);
        trace(context, lines);
        context.clip("evenodd");
        stroke("black", edge, EDGE_OPACITY * (SMALL_EDGE + (1 - SMALL_EDGE) * scale.growth));
        stroke(line, across * 2, 1);
        if (style.line === "double") {
            stroke("black", width * 4, 0.7);
            stroke(line, width * 2, 1);
        }
    }
    context.restore();
}

type Land = Pick<RegionShape, "size" | "waits"> & { region: Pick<Region, "style" | "color"> };

/** The fill and border of land with these outlines. For a `MultiPolygon`. */
export function regionStyle(land: Land, outlines: Corner[][], look: LandLook): Style {
    const { style, color } = land.region;
    return new Style({
        renderer: (coordinates, { context, pixelRatio, resolution }) => {
            const lines = (coordinates as number[][][][]).flat();
            const box = boxOf(lines);
            const scale = scaleRegion(land, resolution);
            if (scale.opacity === 0 || isOffScreen(box, context)) return;

            context.save();
            context.lineJoin = "round";
            context.fillStyle = color;
            context.strokeStyle = color;
            if (style.fill !== "none") {
                context.globalAlpha = look.drawn * scale.opacity;
                const strength = style.strength * scale.fill * (look.pointedOut ? 1.6 : 1);
                const anchor = look.toCanvas?.(outlines[0][0]) ?? lines[0][0];
                // Everything in a fill is measured in px, so a smaller px makes all of it finer
                drawFill(context, lines, style, { box, anchor, strength, ratio: pixelRatio * scale.size });
            }
            if (style.line !== "none") {
                context.globalAlpha = scale.opacity;
                drawBorder(context, lines, { style, color, outlines, look, scale, ratio: pixelRatio });
            }
            context.restore();
        },
    });
}

/** For the point a region's name is at. A border can't tell where that is: OpenLayers leaves out what's off screen. */
export function regionNameStyle(shape: RegionShape, look: LandLook, names: RegionNames): Style {
    const { region } = shape;
    const fade = createFade(look);
    return new Style({
        // Above every region, or a neighbour's border runs across it
        zIndex: 1,
        renderer: (coordinates, { context, pixelRatio, resolution }) => {
            const [x, y] = coordinates as number[];
            const visible = fade(!names.crowded.has(region.id));
            const layout = measureName(shape, 1 / resolution, names.gathered.has(region.id));
            if (!layout || visible === 0) return;
            context.save();
            context.globalAlpha = look.drawn * visible;
            drawName(context, layout, x, y, pixelRatio);
            context.restore();
        },
    });
}
