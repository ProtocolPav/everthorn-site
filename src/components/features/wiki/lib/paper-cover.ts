/**
 * The "paper" cover of a wiki page without a cover image, drawn on the CPU.
 *
 * It is a JavaScript copy of the StaticMeshGradient fragment shader from
 * @paper-design/shaders, with the settings WikiPaperMesh uses (mixing 0,
 * grainMixer 0.37, grainOverlay 0.78). Drawing it here instead of in WebGL
 * means no GPU context per card, no snapshot to encode while the page loads,
 * and one drawing per page however many cards show it.
 *
 * Everything in this file is pure, so it can run in tests and workers.
 */

interface PaperParams {
    /** Four colours, darkest first, as hex. */
    colors: string[];
    positions: number;
    waveX: number;
    waveY: number;
    waveXShift: number;
    waveYShift: number;
    /** Degrees. */
    rotation: number;
    scale: number;
    offsetX: number;
    offsetY: number;
}

export const GRAIN_MIXER = 0.37;
export const GRAIN_OVERLAY = 0.78;

// ─── Hash and palette, deterministic per page ─────────────────────

export function hashString(str: string): number {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
}

function hslToHex(h: number, s: number, l: number): string {
    h /= 360;
    s /= 100;
    l /= 100;
    let r: number, g: number, b: number;
    if (s === 0) {
        r = g = b = l;
    } else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * A four-stop palette per page, in one of three schemes (archival, dusk,
 * split-triad), dark enough for white card text.
 */
function generatePalette(hash: number): string[] {
    const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

    const baseHue = mod(hash, 360);
    const h2 = mod(hash >>> 11, 360);
    const strategy = mod(hash, 3);

    if (strategy === 0) {
        return [
            hslToHex(baseHue, 24, 11),
            hslToHex(mod(baseHue + 20, 360), 42, 23),
            hslToHex(mod(baseHue + 42, 360), 34, 84),
            hslToHex(mod(baseHue + 28, 360), 64, 48),
        ];
    }

    if (strategy === 1) {
        return [
            hslToHex(baseHue, 30, 12),
            hslToHex(mod(baseHue + 188, 360), 48, 25),
            hslToHex(mod(baseHue + 24, 360), 30, 86),
            hslToHex(mod(baseHue + 180, 360), 68, 52),
        ];
    }

    return [
        hslToHex(h2, 26, 12),
        hslToHex(mod(h2 + 30, 360), 46, 24),
        hslToHex(mod(h2 + 56, 360), 32, 87),
        hslToHex(mod(h2 + 145, 360), 60, 50),
    ];
}

/** The shape and colours of a page's cover, from its slug and category. */
export function paperParams(slug: string, category: string): PaperParams {
    const h = hashString(`${slug}::${category}`);

    return {
        rotation: h % 360,
        scale: 0.85 + ((h >> 8) % 35) / 100, // 0.85 - 1.20
        offsetX: (((h >> 12) % 200) - 100) / 300, // -0.33 .. 0.33
        offsetY: (((h >> 16) % 200) - 100) / 300,
        positions: 30 + (h % 28), // 30 - 58
        waveX: 0.32 + ((h >> 4) % 22) / 100, // 0.32 - 0.54
        waveY: 0.85 + ((h >> 6) % 15) / 100, // 0.85 - 1.00
        waveXShift: ((h >> 10) % 100) / 100,
        waveYShift: ((h >> 14) % 100) / 100,
        colors: generatePalette(h),
    };
}

// ─── The shader, in JavaScript ─────────────────────────────────────

const fract = (x: number) => x - Math.floor(x);
const smoothstep01 = (x: number) => {
    const t = x < 0 ? 0 : x > 1 ? 1 : x;
    return t * t * (3 - 2 * t);
};

/** The shader's hash21. */
function hash21(x: number, y: number): number {
    let px = fract(x * 0.3183099) + 0.1;
    let py = fract(y * 0.3678794) + 0.1;
    const d = px * (px + 19.19) + py * (py + 19.19);
    px += d;
    py += d;
    return fract(px * py);
}

/** The shader's valueNoise. */
function valueNoise(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const a = hash21(ix, iy);
    const b = hash21(ix + 1, iy);
    const c = hash21(ix, iy + 1);
    const d = hash21(ix + 1, iy + 1);
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const x1 = a + (b - a) * ux;
    const x2 = c + (d - c) * ux;
    return x1 + (x2 - x1) * uy;
}

const hexToRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// rotate(uv, th) in the shader: mat2(cos, sin, -sin, cos) * uv
const ROT1 = [Math.cos(1), Math.sin(1)];
const ROT2 = [Math.cos(2), Math.sin(2)];

/**
 * Draws a page's cover into RGBA pixels, `width` × `height`, cropped to fill
 * like `object-fit: cover`. One sample per pixel, so the grain is one pixel
 * wide: draw at the size the cover is shown, in CSS pixels, for the paper look.
 */
export function renderPaper(params: PaperParams, width: number, height: number): Uint8ClampedArray {
    const out = new Uint8ClampedArray(width * height * 4);
    const colors = params.colors.map(hexToRgb);
    const count = colors.length;

    const seed = 25 + 0.33 * params.positions;
    const positions = colors.map((_, i) => {
        const a = i * 0.37;
        const b = 0.6 + (i % 3) * 0.3;
        const c = 0.8 + ((i + 1) % 4) * 0.25;
        return [0.5 + 0.5 * Math.sin(seed * b + a), 0.5 + 0.5 * Math.cos(seed * c + a * 1.5)];
    });

    // The vertex shader's object UV for fit: cover, rotated and scaled about the centre
    const longest = Math.max(width, height);
    const boxX = width / longest;
    const boxY = height / longest;
    const angle = (params.rotation * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const TWO_PI = Math.PI * 2;
    const shiftX = TWO_PI * params.waveXShift;
    const shiftY = TWO_PI * params.waveYShift;

    for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
            const x = (((px + 0.5) / width - 0.5) * boxX - params.offsetX) / params.scale;
            const y = ((0.5 - (py + 0.5) / height) * boxY + params.offsetY) / params.scale;
            let ux = cos * x - sin * y + 0.5;
            let uy = sin * x + cos * y + 0.5;

            // Grain, on a 1000-cell grid across the cover
            const gx = ux * 1000;
            const gy = uy * 1000;
            const mixerGrain = 0.4 * GRAIN_MIXER * (valueNoise(gx, gy) - 0.5);

            const cx = ux - 0.5;
            const cy = uy - 0.5;
            const center = 1 - smoothstep01(Math.sqrt(cx * cx + cy * cy));
            for (let i = 1; i <= 2; i++) {
                ux += ((params.waveX * center) / i) * Math.cos(shiftX + i * 2 * smoothstep01(uy));
                uy += ((params.waveY * center) / i) * Math.cos(shiftY + i * 2 * smoothstep01(ux));
            }

            let r = 0;
            let g = 0;
            let b = 0;
            let total = 0;
            for (let i = 0; i < count; i++) {
                const dx = ux - (positions[i][0] + mixerGrain);
                const dy = uy - (positions[i][1] + mixerGrain);
                let w = 1 / (dx * dx + dy * dy + 1e-3);
                if (w >= 1) {
                    // pow(w, 8), the common case near a colour
                    w *= w;
                    w *= w;
                    w *= w;
                } else {
                    w = Math.pow(w, 8 * w);
                }
                r += colors[i][0] * w;
                g += colors[i][1] * w;
                b += colors[i][2] * w;
                total += w;
            }
            total = Math.max(1e-4, total);
            r /= total;
            g /= total;
            b /= total;

            // Grain overlay: lighten or darken towards white or black
            let overlay = valueNoise(ROT1[0] * gx - ROT1[1] * gy + 3, ROT1[1] * gx + ROT1[0] * gy + 3);
            overlay = (overlay + valueNoise(ROT2[0] * gx - ROT2[1] * gy - 1, ROT2[1] * gx + ROT2[0] * gy - 1)) / 2;
            const signed = Math.pow(overlay, 1.3) * 2 - 1;
            const target = signed >= 0 ? 1 : 0;
            const strength = 0.35 * Math.pow(GRAIN_OVERLAY * Math.abs(signed), 0.8);
            r += (target - r) * strength;
            g += (target - g) * strength;
            b += (target - b) * strength;

            const o = (py * width + px) * 4;
            out[o] = r * 255;
            out[o + 1] = g * 255;
            out[o + 2] = b * 255;
            out[o + 3] = 255;
        }
    }

    return out;
}
