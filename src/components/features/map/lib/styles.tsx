// OpenLayers styles for the live map.
// Markers render on a canvas, so the old Leaflet HTML `divIcon`s are redrawn here pixel for pixel.
import { Circle as CircleStyle, Fill, Icon, RegularShape, Stroke, Style, Text } from "ol/style";

const pixelRatio = () => (typeof window === "undefined" ? 1 : Math.max(1, window.devicePixelRatio || 1));

// --- Fonts -------------------------------------------------------------------------------------

const FONT_TEN = "'Minecraft Ten', sans-serif";
const FONT_SEVEN = "'Minecraft Seven', monospace";

let fontsReady: Promise<void> | null = null;

/** Resolves once the Minecraft fonts can be drawn on a canvas. Clears cached text styles. */
export function ensureMapFonts(): Promise<void> {
    if (!fontsReady) {
        fontsReady = Promise.all([
            document.fonts.load(`17px ${FONT_TEN}`),
            document.fonts.load(`12px ${FONT_SEVEN}`),
        ])
            .catch(() => undefined)
            .then(() => {
                textStyleCache.clear();
            });
    }
    return fontsReady;
}

// --- Canvas helpers ----------------------------------------------------------------------------

function createCanvas(width: number, height: number) {
    const ratio = pixelRatio();
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(ratio, ratio);
    return { canvas, ctx, ratio };
}

/** Draws text vertically centered in a box, like `line-height: 1` + flex centering. */
function drawCenteredText(ctx: CanvasRenderingContext2D, text: string, cx: number, top: number, height: number) {
    const m = ctx.measureText(text);
    const ascent = m.actualBoundingBoxAscent;
    const descent = m.actualBoundingBoxDescent;
    ctx.fillText(text, cx, top + (height + ascent - descent) / 2);
}

/** Beveled block face: CSS `box-shadow: inset 2px 2px light, inset -2px -2px dark`. */
function drawBevel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    light: string,
    dark: string,
    size = 2,
) {
    ctx.fillStyle = dark;
    ctx.fillRect(x, y + h - size, w, size);
    ctx.fillRect(x + w - size, y, size, h);
    ctx.fillStyle = light;
    ctx.fillRect(x, y, w - size, size);
    ctx.fillRect(x, y, size, h - size);
}

const textStyleCache = new Map<string, Style>();

// --- 1. MINECRAFT BLOCK STYLE (cluster count) --------------------------------------------------

const BLOCK_PALETTES = {
    grass: { bg: "#74a753", border: "#092B00", light: "rgba(255,255,255,0.3)", dark: "rgba(0,0,0,0.25)" },
    gold: { bg: "#f0c534", border: "#594A00", light: "rgba(255,255,255,0.4)", dark: "rgba(0,0,0,0.2)" },
    diamond: { bg: "#64efff", border: "#005954", light: "rgba(255,255,255,0.5)", dark: "rgba(0,0,0,0.2)" },
};

const BLOCK_SIZE = 32;

export function createMinecraftBlockStyle(count: number): Style {
    const key = `block:${count}`;
    const cached = textStyleCache.get(key);
    if (cached) return cached;

    const c = count >= 30 ? BLOCK_PALETTES.diamond : count >= 10 ? BLOCK_PALETTES.gold : BLOCK_PALETTES.grass;
    const { canvas, ctx, ratio } = createCanvas(BLOCK_SIZE, BLOCK_SIZE);

    // border: 2px solid
    ctx.fillStyle = c.border;
    ctx.fillRect(0, 0, BLOCK_SIZE, BLOCK_SIZE);
    ctx.fillStyle = c.bg;
    ctx.fillRect(2, 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
    drawBevel(ctx, 2, 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4, c.light, c.dark);

    // 17px white text, text-shadow: 1px 1px 0 #696969
    ctx.font = `17px ${FONT_TEN}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const text = String(count);
    ctx.fillStyle = "#696969";
    drawCenteredText(ctx, text, BLOCK_SIZE / 2 + 1, 1, BLOCK_SIZE);
    ctx.fillStyle = "#fff";
    drawCenteredText(ctx, text, BLOCK_SIZE / 2, 0, BLOCK_SIZE);

    const style = new Style({
        image: new Icon({ img: canvas, scale: 1 / ratio, anchor: [0.5, 0.5] }),
        zIndex: 1000 + count,
    });
    textStyleCache.set(key, style);
    return style;
}

// --- 3. MARKER ICONS ---------------------------------------------------------------------------

const iconStyleCache = new Map<string, Style>();

interface MarkerIconOptions {
    /** Icon size in CSS px (Leaflet `iconSize`). */
    size: [number, number];
    /** Anchor as a fraction of the size (Leaflet `iconAnchor` / `iconSize`). */
    anchor: [number, number];
}

/** A plain image marker, cached per source and size. */
export function createMarkerIconStyle(src: string, { size, anchor }: MarkerIconOptions): Style {
    const key = `${src}:${size.join("x")}:${anchor.join(",")}`;
    const cached = iconStyleCache.get(key);
    if (cached) return cached;

    const style = new Style({
        image: new Icon({ src, width: size[0], height: size[1], anchor }),
    });
    iconStyleCache.set(key, style);
    return style;
}

// --- 4. PLAYER HEADS ---------------------------------------------------------------------------

const PLAYER_ICON_SIZE = 24;
/** Tailwind `rounded` (0.25rem) on a 24px icon. */
const PLAYER_ICON_RADIUS = 4;

const playerCanvasCache = new Map<string, Promise<HTMLCanvasElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

/**
 * Renders a player icon with the old CSS classes baked in: `rounded`, and for players underground
 * `grayscale contrast-125`. Uses blend modes rather than pixel reads, so cross-origin skins work.
 */
export function loadPlayerIcon(src: string, underground: boolean): Promise<HTMLCanvasElement> {
    const key = `${src}:${underground}`;
    let promise = playerCanvasCache.get(key);
    if (!promise) {
        promise = loadImage(src).then((img) => {
            const size = PLAYER_ICON_SIZE;
            const { canvas, ctx } = createCanvas(size, size);

            ctx.beginPath();
            ctx.roundRect(0, 0, size, size, PLAYER_ICON_RADIUS);
            ctx.clip();

            if (underground && "filter" in ctx) ctx.filter = "contrast(1.25)";
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, 0, 0, size, size);
            ctx.filter = "none";

            if (underground) {
                // grayscale: take luminosity from the image, saturation 0 from the fill
                ctx.globalCompositeOperation = "saturation";
                ctx.fillStyle = "#808080";
                ctx.fillRect(0, 0, size, size);
                // restore the image's transparency
                ctx.globalCompositeOperation = "destination-in";
                ctx.drawImage(img, 0, 0, size, size);
                ctx.globalCompositeOperation = "source-over";
            }
            return canvas;
        });
        promise.catch(() => playerCanvasCache.delete(key));
        playerCanvasCache.set(key, promise);
    }
    return promise;
}

export function createPlayerIconStyle(img: HTMLCanvasElement | string, opacity: number): Style {
    const icon =
        typeof img === "string"
            ? new Icon({ src: img, width: PLAYER_ICON_SIZE, height: PLAYER_ICON_SIZE, opacity })
            : new Icon({ img, scale: PLAYER_ICON_SIZE / (img.width || PLAYER_ICON_SIZE), opacity });
    // Players draw above projects and pins
    return new Style({ image: icon, zIndex: 10 });
}

// --- 6. SPOTS ----------------------------------------------------------------------------------
// Gold like quests on the public map. The one being edited is white, like whatever is picked in a panel.

const SPOT_GOLD = "#fbbf24";
/** Keeps lines readable on light land. */
const CASING = "rgba(0,0,0,0.45)";

/** A gold block on a spot, with a number or without. */
export function createSpotBadgeStyle(text: string, active: boolean): Style {
    const key = `spot:${text}:${active}`;
    const cached = textStyleCache.get(key);
    if (cached) return cached;

    const size = text ? 22 : 16;
    const ring = 2;
    const total = size + ring * 2;
    const c = BLOCK_PALETTES.gold;
    const { canvas, ctx, ratio } = createCanvas(total, total);
    ctx.fillStyle = active ? "#fff" : "rgba(0,0,0,0.4)";
    ctx.fillRect(0, 0, total, total);
    ctx.fillStyle = c.border;
    ctx.fillRect(ring, ring, size, size);
    ctx.fillStyle = c.bg;
    ctx.fillRect(ring + 2, ring + 2, size - 4, size - 4);
    drawBevel(ctx, ring + 2, ring + 2, size - 4, size - 4, c.light, c.dark);
    ctx.font = `12px ${FONT_SEVEN}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#2b2100";
    drawCenteredText(ctx, text, total / 2, 0, total);

    const style = new Style({
        // Always drawn: only names give way to each other
        image: new Icon({ img: canvas, scale: 1 / ratio, anchor: [0.5, 0.5], declutterMode: "none" }),
        zIndex: active ? 10 : 5,
    });
    textStyleCache.set(key, style);
    return style;
}

/** The name above a spot. */
export function createSpotNameStyle(name: string): Style {
    const key = `spot-name:${name}`;
    const cached = textStyleCache.get(key);
    if (cached) return cached;
    const style = new Style({
        text: new Text({
            text: name,
            font: `12px ${FONT_SEVEN}`,
            offsetY: -26,
            padding: [5, 6, 3, 7],
            fill: new Fill({ color: "#fff" }),
            backgroundFill: new Fill({ color: "rgba(10,10,10,0.8)" }),
        }),
        zIndex: 4,
    });
    textStyleCache.set(key, style);
    return style;
}

export const SPOT_AREA_STYLE = [
    new Style({ stroke: new Stroke({ color: CASING, width: 4 }), fill: new Fill({ color: withAlpha(SPOT_GOLD, 0.14) }) }),
    new Style({ stroke: new Stroke({ color: SPOT_GOLD, width: 2 }) }),
];

export const ACTIVE_AREA_STYLE = [
    new Style({ stroke: new Stroke({ color: CASING, width: 6 }), fill: new Fill({ color: withAlpha(SPOT_GOLD, 0.24) }) }),
    new Style({ stroke: new Stroke({ color: "#fff", width: 3 }) }),
];

/** Around a single block, to find it between the pins. */
export const ACTIVE_RING_STYLE = new Style({
    image: new CircleStyle({
        radius: 22,
        stroke: new Stroke({ color: "#fff", width: 2.5 }),
        fill: new Fill({ color: withAlpha(SPOT_GOLD, 0.24) }),
    }),
});

/** From the middle to the edge, while that is dragged. */
export const RADIUS_LINE_STYLE = new Style({ stroke: new Stroke({ color: "#fff", width: 2, lineDash: [2, 5] }) });

/** The radius next to the edge, while it is dragged. */
export function createRadiusLabelStyle(radius: number): Style {
    return createSizeLabelStyle(`${radius} ${radius === 1 ? "block" : "blocks"}`);
}

/** Next to what's being drawn or resized. */
export function createSizeLabelStyle(text: string): Style {
    return new Style({
        text: new Text({
            text,
            font: `12px ${FONT_SEVEN}`,
            offsetX: 16,
            textAlign: "left",
            padding: [5, 6, 3, 7],
            fill: new Fill({ color: "#000" }),
            backgroundFill: new Fill({ color: "#fff" }),
        }),
        zIndex: 20,
    });
}

// --- 5. POLYGONS -------------------------------------------------------------------------------

/** Leaflet.markercluster's default "coverage on hover" polygon (Leaflet default path style). */
export const CLUSTER_COVERAGE_STYLE = new Style({
    stroke: new Stroke({ color: "#3388ff", width: 3 }),
    fill: new Fill({ color: "rgba(51,136,255,0.2)" }),
});

/** Spiderfy legs (Leaflet.markercluster default `spiderLegPolylineOptions`). */
export const SPIDER_LEG_STYLE = new Style({
    stroke: new Stroke({ color: "rgba(34,34,34,0.5)", width: 1.5 }),
});

function withAlpha(hex: string, alpha: number): string {
    const value = hex.replace("#", "");
    const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
    const n = parseInt(full, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// --- 7. MARKS ----------------------------------------------------------------------------------
// Something that happened on a block: grey for the everyday, red for deaths, violet for script events.

function createMarkStyle(color: string, radius: number, zIndex: number): Style {
    return new Style({
        zIndex,
        image: new RegularShape({ points: 4, angle: Math.PI / 4, radius, fill: new Fill({ color }), stroke: new Stroke({ color: "rgba(0, 0, 0, 0.75)", width: 2 }) }),
    });
}

export const MARK_STYLES = {
    grey: createMarkStyle("#e4e4e7", 7, 0),
    violet: createMarkStyle("#8b5cf6", 7, 1),
    red: createMarkStyle("#ef4444", 7, 2),
};

export const POINTED_MARK_STYLE = createMarkStyle("#0ea5e9", 10, 3);
