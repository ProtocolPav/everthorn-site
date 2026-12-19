// Draws a Rollback banner to a PNG on the server, for share images. Same
// layering as McBanner in the browser: the base dye, each pattern's dye cut
// out by its mask, then the base texture's shading multiplied over it all.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

import { DYE_COLORS } from "../mc-assets.ts";
import type { BannerOut } from "../../types/rollback";

interface Image {
    width: number;
    height: number;
    data: Uint8Array;
}

/** Public files live in public/ in dev and .output/public/ once built. */
function publicFile(path: string): string | null {
    for (const root of [".output/public", "public"]) {
        const full = join(process.cwd(), root, path);
        if (existsSync(full)) return full;
    }
    return null;
}

const decoded = new Map<string, Image | null>();

/** Decoded textures are kept for the life of the server: there are only a few dozen, all tiny. */
function readPng(path: string): Image | null {
    if (decoded.has(path)) return decoded.get(path) ?? null;
    const full = publicFile(path);
    const image = full ? decode(full) : null;
    decoded.set(path, image);
    return image;
}

function decode(full: string): Image {
    const png = PNG.sync.read(readFileSync(full));
    return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
}

function rgb(hex: string): [number, number, number] {
    return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function dye(name: string): [number, number, number] {
    return rgb(DYE_COLORS[name as keyof typeof DYE_COLORS] ?? DYE_COLORS.white);
}

/** Nearest-neighbour upscale, so pixels stay square once it's in the card. */
function scale(image: Image, factor: number): Image {
    const width = image.width * factor;
    const height = image.height * factor;
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const from = ((Math.floor(y / factor) * image.width) + Math.floor(x / factor)) * 4;
            data.set(image.data.subarray(from, from + 4), (y * width + x) * 4);
        }
    }
    return { width, height, data };
}

function encode(image: Image): Buffer {
    const png = new PNG({ width: image.width, height: image.height });
    png.data = Buffer.from(image.data);
    return PNG.sync.write(png);
}

/** The banner as a PNG, `factor` times its 20×40 texture size. */
function bannerPng(banner: BannerOut, factor = 12): Buffer | null {
    const base = readPng("mc/banner/base.png");
    if (!base) return null;
    const { width, height } = base;
    const colour = new Float32Array(width * height * 3);
    const [br, bg, bb] = dye(banner.base);
    for (let i = 0; i < width * height; i++) colour.set([br, bg, bb], i * 3);

    for (const layer of banner.layers) {
        if (!/^[a-z_]+$/.test(layer.pattern)) continue;
        const mask = readPng(`mc/banner/${layer.pattern}.png`);
        if (!mask || mask.width !== width || mask.height !== height) continue;
        const [r, g, b] = dye(layer.color);
        for (let i = 0; i < width * height; i++) {
            const a = mask.data[i * 4 + 3] / 255;
            if (a === 0) continue;
            colour[i * 3] += (r - colour[i * 3]) * a;
            colour[i * 3 + 1] += (g - colour[i * 3 + 1]) * a;
            colour[i * 3 + 2] += (b - colour[i * 3 + 2]) * a;
        }
    }

    const out = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round((colour[i * 3 + c] * base.data[i * 4 + c]) / 255);
        out[i * 4 + 3] = base.data[i * 4 + 3];
    }
    return encode(scale({ width, height, data: out }, factor));
}

/** A block texture scaled up for tiling as a background. */
function tilePng(path: string, factor = 8): Buffer | null {
    const image = readPng(path);
    return image ? encode(scale(image, factor)) : null;
}

export { bannerPng, publicFile, tilePng };
