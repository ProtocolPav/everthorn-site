import { Icon, Style } from "ol/style";

import { NAME_FONT, hasNameFont, measureName, type NameLayout, type RegionNames } from "@/components/features/map/lib/region-names.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";
import type { Region } from "@/components/features/map/types";

/** How a layer of land looks right now. It changes while it's drawn in or fades away. */
export interface LandLook {
    /** How much of the lines is drawn, 0 to 1. */
    drawn: number;
    /** It's being pointed at in the control bar. */
    pointedOut: boolean;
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

function trace(context: CanvasRenderingContext2D, line: Line) {
    context.beginPath();
    for (const [x, y] of line) context.lineTo(x, y);
}

const targets = new Map<string, Style>();

/** Something to click where a region's name is. The name itself is drawn with the land, so it never moves or jumps. */
export function regionNameTarget({ region, name }: RegionShape, resolution: number): Style | undefined {
    const layout = measureName(region.name, name.width, 1 / resolution, true);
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

function boxOf(line: Line) {
    const xs = line.map(([x]) => x);
    const ys = line.map(([, y]) => y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

function isOffScreen({ left, top, width, height }: ReturnType<typeof boxOf>, { canvas }: CanvasRenderingContext2D) {
    return left > canvas.width || top > canvas.height || left + width < 0 || top + height < 0;
}

export function regionStyle(region: Pick<Region, "color">, look: LandLook): Style {
    return new Style({
        renderer: (coordinates, { context, pixelRatio }) => {
            const [border] = coordinates as number[][][];
            const strength = look.pointedOut ? 1.6 : 1;
            const box = boxOf(border);
            if (isOffScreen(box, context)) return;
            const { left, top, width, height } = box;

            context.save();
            context.lineJoin = "round";
            context.save();
            trace(context, border);
            context.clip();
            context.fillStyle = region.color;
            context.globalAlpha = 0.1 * strength * look.drawn;
            context.fillRect(left, top, width, height);
            context.strokeStyle = region.color;
            for (const band of INNER_GLOW) {
                context.globalAlpha = band.opacity * strength * look.drawn;
                context.lineWidth = band.width * pixelRatio;
                trace(context, border);
                context.stroke();
            }
            context.restore();

            if (look.drawn < 1) {
                const length = lengthOf(border);
                context.setLineDash([length * look.drawn, length]);
            }
            trace(context, border);
            context.globalAlpha = 0.35;
            context.strokeStyle = "black";
            context.lineWidth = 4 * pixelRatio;
            context.stroke();
            context.globalAlpha = 1;
            context.strokeStyle = region.color;
            context.lineWidth = 2 * pixelRatio;
            context.stroke();
            context.restore();
        },
    });
}

/** For the point a region's name is at. A border can't tell where that is: OpenLayers leaves out what's off screen. */
export function regionNameStyle({ region, name }: RegionShape, look: LandLook, names: RegionNames): Style {
    const fade = createFade(look);
    return new Style({
        // Above every region, or a neighbour's border runs across it
        zIndex: 1,
        renderer: (coordinates, { context, pixelRatio, resolution }) => {
            const [x, y] = coordinates as number[];
            const visible = fade(!names.crowded.has(region.id));
            const layout = measureName(region.name, name.width, 1 / resolution, names.gathered.has(region.id));
            if (!layout || visible === 0) return;
            context.save();
            context.globalAlpha = look.drawn * visible;
            drawName(context, layout, x, y, pixelRatio);
            context.restore();
        },
    });
}
