/**
 * Syncs the Minecraft textures and sounds Rollback uses from Mojang's
 * Bedrock resource pack (github.com/Mojang/bedrock-samples) into public/mc.
 *
 *   bun run sync:mc
 *
 * Fetches only the folders it needs (git sparse checkout, cached in
 * .cache/mc-assets), converts .tga to .png and FMOD sounds to .m4a (needs
 * ffmpeg), crops mob faces and banner fronts, and writes:
 *   public/mc/**               the files the site serves (committed)
 *   ../generated/mc-assets.json   paths, nine-slice data and id fallbacks
 *   ../generated/mc-ui.css        nine-slice classes for the UI sprites
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { PNG } from "pngjs";

import { decodeFsb, encodeWav } from "./fsb.ts";
import {
    BANNER_FOLDER,
    BANNER_FRONT,
    EXTRA_TEXTURES,
    GROUND_TEXTURES,
    GROUND_TINTS,
    MOB_FACES,
    PACK_REPO,
    PACK_VERSION,
    SOUNDS,
    UI_SPRITES,
} from "./manifest.ts";
import { decodeTga } from "./tga.ts";
import type { RgbaImage } from "./tga.ts";

// This file is src/components/features/rollback/scripts/sync.ts.
const ROOT = fileURLToPath(new URL("../../../../..", import.meta.url));
const CACHE = join(ROOT, ".cache", "mc-assets", PACK_VERSION);
const PACK = join(CACHE, "resource_pack");
const TEXTURES = join(PACK, "textures");
const PUBLIC_DIR = join(ROOT, "public", "mc");
const GENERATED_DIR = fileURLToPath(new URL("../generated", import.meta.url));
const PUBLIC_PREFIX = "/mc";

// ---------------------------------------------------------------- fetching

function run(command: string, args: string[], cwd?: string): void {
    const result = spawnSync(command, args, { cwd, stdio: "inherit" });
    if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed`);
}

function sparsePatterns(): string[] {
    const textures = "/resource_pack/textures";
    return [
        "/resource_pack/blocks.json",
        `${textures}/terrain_texture.json`,
        `${textures}/item_texture.json`,
        `${textures}/blocks/`,
        `${textures}/items/`,
        `${textures}/environment/destroy_stage_*`,
        `${textures}/${BANNER_FOLDER}/`,
        ...Object.values(MOB_FACES).map((mob) => `${textures}/entity/${mob.texture}.*`),
        ...UI_SPRITES.map((name) => `${textures}/ui/${name}.*`),
        ...Object.values(SOUNDS).map((path) => `/resource_pack/sounds/${path}.fsb`),
    ];
}

function fetchPack(): void {
    if (!existsSync(join(CACHE, ".git"))) {
        console.log(`Fetching bedrock-samples ${PACK_VERSION}…`);
        mkdirSync(dirname(CACHE), { recursive: true });
        run("git", [
            "-c", "advice.detachedHead=false", "clone", "--quiet", "--depth", "1", "--filter=blob:none", "--sparse",
            "--branch", PACK_VERSION, PACK_REPO, CACHE,
        ]);
    }
    run("git", ["sparse-checkout", "set", "--no-cone", ...sparsePatterns()], CACHE);
}

// ---------------------------------------------------------------- images

/** Finds a texture by path without extension, preferring .png over .tga. */
function findTexture(pathWithoutExtension: string): string | null {
    for (const extension of [".png", ".tga"]) {
        const path = join(TEXTURES, pathWithoutExtension + extension);
        if (existsSync(path)) return path;
    }
    return null;
}

function readImage(path: string): RgbaImage {
    const bytes = readFileSync(path);
    if (path.endsWith(".tga")) return decodeTga(new Uint8Array(bytes));
    const png = PNG.sync.read(bytes);
    return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
}

function writeImage(image: RgbaImage, path: string): void {
    const png = new PNG({ width: image.width, height: image.height });
    png.data = Buffer.from(image.data);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, PNG.sync.write(png));
}

function crop(image: RgbaImage, x: number, y: number, width: number, height: number): RgbaImage {
    const data = new Uint8Array(width * height * 4);
    for (let row = 0; row < height; row++) {
        const from = ((y + row) * image.width + x) * 4;
        data.set(image.data.subarray(from, from + width * 4), row * width * 4);
    }
    return { width, height, data };
}

function opaque(image: RgbaImage): RgbaImage {
    const data = new Uint8Array(image.data);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    return { width: image.width, height: image.height, data };
}

/** Draws `top` over `bottom` (same size) with alpha blending. */
function composite(bottom: RgbaImage, top: RgbaImage): RgbaImage {
    const data = new Uint8Array(bottom.data);
    for (let i = 0; i < data.length; i += 4) {
        const alpha = top.data[i + 3] / 255;
        if (alpha === 0) continue;
        for (let c = 0; c < 3; c++) data[i + c] = Math.round(top.data[i + c] * alpha + data[i + c] * (1 - alpha));
        data[i + 3] = Math.max(data[i + 3], top.data[i + 3]);
    }
    return { width: bottom.width, height: bottom.height, data };
}

/** Animated block textures are vertical strips of square frames; keep the first. */
function firstFrame(image: RgbaImage): RgbaImage {
    if (image.height > image.width && image.height % image.width === 0) {
        return crop(image, 0, 0, image.width, image.width);
    }
    return image;
}

/** Copies a texture to public/mc, returning its public URL, or null if the pack lacks it. */
function copyTexture(source: string, target: string, transform: (image: RgbaImage) => RgbaImage = firstFrame): string | null {
    const path = findTexture(source);
    if (!path) return null;
    writeImage(transform(readImage(path)), join(PUBLIC_DIR, `${target}.png`));
    return `${PUBLIC_PREFIX}/${target}.png`;
}

// ---------------------------------------------------------------- pack json

/** The pack's JSON files allow comments and trailing commas. */
function readLooseJson<T>(path: string): T {
    const text = readFileSync(path, "utf8");
    let out = "";
    let inString = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (inString) {
            out += char;
            if (char === "\\") out += text[++i] ?? "";
            else if (char === "\"") inString = false;
        } else if (char === "\"") {
            inString = true;
            out += char;
        } else if (char === "/" && text[i + 1] === "/") {
            while (i < text.length && text[i] !== "\n") i++;
            out += "\n";
        } else if (char === "/" && text[i + 1] === "*") {
            i = text.indexOf("*/", i + 2);
            if (i === -1) break;
            i++;
        } else {
            out += char;
        }
    }
    return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1")) as T;
}

type TextureRef = string | { path: string } | Array<string | { path: string }>;

interface TextureAtlas {
    texture_data: Record<string, { textures: TextureRef }>;
}

type BlockFaces = string | Record<string, string>;

/** Path under textures/ (no extension) of the first texture an atlas entry names. */
function atlasPath(atlas: TextureAtlas, key: string): string | null {
    const entry = atlas.texture_data[key];
    if (!entry) return null;
    let ref: TextureRef | undefined = entry.textures;
    if (Array.isArray(ref)) ref = ref[0];
    if (!ref) return null;
    const path = typeof ref === "string" ? ref : ref.path;
    if (typeof path !== "string") return null;
    return path.replace(/^textures\//, "");
}

/** The atlas key a block shows on its side (or any face it has). */
function blockFaceKey(faces: BlockFaces): string | null {
    if (typeof faces === "string") return faces;
    return faces.side ?? faces.north ?? faces.up ?? Object.values(faces)[0] ?? null;
}

async function knownTextureIds(): Promise<Set<string>> {
    const module = await import("minecraft-textures/dist/textures/json/26.1.id.json");
    const items = (module.default ?? module).items as Record<string, unknown>;
    return new Set(Object.keys(items));
}

/**
 * Block and item icons for ids the minecraft-textures package doesn't know
 * (mostly Bedrock-only names). The site tries that package first.
 */
async function syncFallbackIcons(): Promise<{ blocks: Record<string, string>; items: Record<string, string> }> {
    const known = await knownTextureIds();
    const terrain = readLooseJson<TextureAtlas>(join(TEXTURES, "terrain_texture.json"));
    const itemAtlas = readLooseJson<TextureAtlas>(join(TEXTURES, "item_texture.json"));
    const blockDefs = readLooseJson<Record<string, { textures?: BlockFaces }>>(join(PACK, "blocks.json"));

    const blocks: Record<string, string> = {};
    const items: Record<string, string> = {};
    const written = new Map<string, string | null>();

    function copyOnce(path: string): string | null {
        if (!written.has(path)) written.set(path, copyTexture(path, path));
        return written.get(path) ?? null;
    }

    for (const [name, definition] of Object.entries(blockDefs)) {
        const id = `minecraft:${name}`;
        if (name === "format_version" || known.has(id) || !definition.textures) continue;
        const key = blockFaceKey(definition.textures);
        const path = key ? atlasPath(terrain, key) : null;
        const url = path ? copyOnce(path) : null;
        if (url) blocks[id] = url;
    }

    // Texture names in item_texture.json often differ from item ids, so only
    // ids that really exist (per @minecraft/vanilla-data) with a same-named
    // texture get a fallback.
    const { MinecraftItemTypes } = await import("@minecraft/vanilla-data");
    for (const id of Object.values(MinecraftItemTypes) as string[]) {
        const name = id.replace(/^minecraft:/, "");
        if (known.has(id) || blocks[id] || !itemAtlas.texture_data[name]) continue;
        const path = atlasPath(itemAtlas, name);
        const url = path ? copyOnce(path) : null;
        if (url) items[id] = url;
    }

    return { blocks, items };
}

// ---------------------------------------------------------------- sections

function syncBanners(): { base: string; patterns: Record<string, string> } {
    const folder = join(TEXTURES, BANNER_FOLDER);
    const names = new Set(
        readdirSync(folder)
            .filter((file) => /^banner_.+\.(png|tga)$/.test(file) && !file.includes("_mers"))
            // banner_illager is the full ominous banner, not a pattern mask.
            .filter((file) => !file.startsWith("banner_pattern_") && !file.startsWith("banner_illager"))
            .map((file) => file.replace(/\.(png|tga)$/, "")),
    );

    const frontOf = (image: RgbaImage) => {
        const scale = image.width / 64;
        const [x, y, width, height] = BANNER_FRONT;
        return crop(image, x * scale, y * scale, width * scale, height * scale);
    };

    const patterns: Record<string, string> = {};
    let base = "";
    for (const name of [...names].sort()) {
        const id = name.replace(/^banner_/, "");
        const url = copyTexture(`${BANNER_FOLDER}/${name}`, `banner/${id}`, frontOf);
        if (!url) continue;
        if (id === "base") base = url;
        else patterns[id] = url;
    }
    if (!base) throw new Error("Banner base texture missing");
    return { base, patterns };
}

function syncMobFaces(): Record<string, string> {
    const faces: Record<string, string> = {};
    for (const [id, mob] of Object.entries(MOB_FACES)) {
        const url = copyTexture(`entity/${mob.texture}`, `mobs/${id}`, (image) => {
            const scale = image.width / mob.textureWidth;
            const [x, y, width, height] = mob.face.map((value) => value * scale);
            // Bedrock uses the alpha of some entity textures as a mask (eyes,
            // tint), not transparency, so the face itself is made opaque.
            let face = opaque(crop(image, x, y, width, height));
            if (mob.overlay) {
                const [ox, oy] = mob.overlay.map((value) => value * scale);
                face = composite(face, crop(image, ox, oy, width, height));
            }
            return face;
        });
        if (url) faces[`minecraft:${id}`] = url;
        else console.warn(`  missing mob texture: ${mob.texture}`);
    }
    return faces;
}

interface UiSprite {
    src: string;
    width: number;
    height: number;
    /** Nine-slice insets in image pixels: top, right, bottom, left. */
    slice: [number, number, number, number] | null;
    /** Size the sprite is designed for in UI units (image pixels ÷ scale). */
    base: [number, number];
}

function syncUi(): Record<string, UiSprite> {
    const sprites: Record<string, UiSprite> = {};
    for (const name of UI_SPRITES) {
        const path = findTexture(`ui/${name}`);
        if (!path) {
            console.warn(`  missing UI sprite: ${name}`);
            continue;
        }
        const image = readImage(path);
        writeImage(image, join(PUBLIC_DIR, "ui", `${name}.png`));

        const jsonPath = join(TEXTURES, "ui", `${name}.json`);
        let slice: UiSprite["slice"] = null;
        let base: [number, number] = [image.width, image.height];
        if (existsSync(jsonPath)) {
            const info = readLooseJson<{ nineslice_size?: number | number[]; base_size?: [number, number] }>(jsonPath);
            if (info.base_size) base = info.base_size;
            const scale = image.width / base[0];
            const size = info.nineslice_size;
            if (typeof size === "number") {
                slice = [size, size, size, size].map((value) => value * scale) as UiSprite["slice"];
            } else if (Array.isArray(size) && size.length === 4) {
                // Bedrock order is left, top, right, bottom.
                const [left, topInset, right, bottom] = size;
                slice = [topInset, right, bottom, left].map((value) => value * scale) as UiSprite["slice"];
            }
        }
        sprites[name] = { src: `${PUBLIC_PREFIX}/ui/${name}.png`, width: image.width, height: image.height, slice, base };
    }
    return sprites;
}

/** Multiplies a hex colour into every pixel, as the game does for grass and leaves. */
function tint(hex: string): (image: RgbaImage) => RgbaImage {
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    return (image) => {
        const frame = firstFrame(image);
        const data = new Uint8Array(frame.data);
        for (let i = 0; i < data.length; i += 4) {
            data[i] = Math.round((data[i] * r) / 255);
            data[i + 1] = Math.round((data[i + 1] * g) / 255);
            data[i + 2] = Math.round((data[i + 2] * b) / 255);
        }
        return { width: frame.width, height: frame.height, data };
    };
}

function syncTextureList(list: string[], folder: string, target: string, tints: Record<string, string> = {}): Record<string, string> {
    const urls: Record<string, string> = {};
    for (const name of list) {
        const source = folder ? `${folder}/${name}` : name;
        const color = tints[name];
        const url = copyTexture(source, `${target}/${name.split("/").pop()}`, color ? tint(color) : firstFrame);
        if (url) urls[name.split("/").pop()!] = url;
        else console.warn(`  missing texture: ${source}`);
    }
    return urls;
}

function hasFfmpeg(): boolean {
    return spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
}

function syncSounds(): Record<string, string> {
    // Sounds are committed as .m4a; writing .wav instead would change every URL.
    if (!hasFfmpeg()) throw new Error("ffmpeg is required to encode sounds (install it and run again)");
    const scratch = join(CACHE, "wav");
    mkdirSync(scratch, { recursive: true });

    const sounds: Record<string, string> = {};
    for (const [key, path] of Object.entries(SOUNDS)) {
        const source = join(PACK, "sounds", `${path}.fsb`);
        if (!existsSync(source)) {
            console.warn(`  missing sound: ${path}`);
            continue;
        }
        const [sound] = decodeFsb(new Uint8Array(readFileSync(source)));
        if (!sound) continue;
        const outDir = join(PUBLIC_DIR, "sounds");
        mkdirSync(outDir, { recursive: true });
        const wavPath = join(scratch, `${key}.wav`);
        writeFileSync(wavPath, encodeWav(sound));
        // bitexact and no metadata, so different ffmpeg versions write the same file.
        run("ffmpeg", [
            "-v", "error", "-y", "-i", wavPath, "-map_metadata", "-1",
            "-fflags", "+bitexact", "-flags:a", "+bitexact",
            "-c:a", "aac", "-b:a", "96k", join(outDir, `${key}.m4a`),
        ]);
        sounds[key] = `${PUBLIC_PREFIX}/sounds/${key}.m4a`;
    }
    return sounds;
}

// ---------------------------------------------------------------- output

function uiCss(sprites: Record<string, UiSprite>): string {
    const lines = [
        "/* Generated by src/components/features/rollback/scripts/sync.ts — do not edit. */",
        "/* Nine-slice classes for Minecraft UI sprites. Scale with --mc-ui-scale (default 2px per UI pixel). */",
        "",
    ];
    for (const [name, sprite] of Object.entries(sprites)) {
        if (!sprite.slice) continue;
        const [top, right, bottom, left] = sprite.slice;
        // A slice wider than the image (e.g. the 1px hotbar caps) can't be drawn as a frame.
        if (left + right >= sprite.width || top + bottom >= sprite.height) continue;
        const className = `mc-ui-${name.replace(/([a-z])([A-Z])/g, "$1-$2").replace(/_/g, "-").toLowerCase()}`;
        const scale = sprite.width / sprite.base[0];
        const insets = sprite.slice.map((value) => value / scale);
        const widths = insets.every((value) => value === insets[0]) ? [insets[0]] : insets;
        lines.push(
            `.${className} {`,
            `    border-style: solid;`,
            `    border-width: ${widths.map((value) => `calc(${value} * var(--mc-ui-scale, 2px))`).join(" ")};`,
            `    border-image: url("${sprite.src}") ${sprite.slice.join(" ")} fill / 1 / 0 stretch;`,
            `    image-rendering: pixelated;`,
            `}`,
            "",
        );
    }
    return lines.join("\n");
}

async function main(): Promise<void> {
    fetchPack();

    console.log("Writing public/mc…");
    rmSync(PUBLIC_DIR, { recursive: true, force: true });
    mkdirSync(PUBLIC_DIR, { recursive: true });

    const banner = syncBanners();
    const mobs = syncMobFaces();
    const ui = syncUi();
    const grounds = syncTextureList(GROUND_TEXTURES, "blocks", "grounds", GROUND_TINTS);
    const extras = syncTextureList(EXTRA_TEXTURES, "", "extras");
    const fallbacks = await syncFallbackIcons();
    const sounds = syncSounds();

    const manifest = {
        source: `Mojang/bedrock-samples ${PACK_VERSION}`,
        version: PACK_VERSION,
        banner,
        mobs,
        ui,
        grounds,
        extras,
        blocks: fallbacks.blocks,
        items: fallbacks.items,
        sounds,
    };

    mkdirSync(GENERATED_DIR, { recursive: true });
    writeFileSync(join(GENERATED_DIR, "mc-assets.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    writeFileSync(join(GENERATED_DIR, "mc-ui.css"), uiCss(ui));

    const count = (record: Record<string, unknown>) => Object.keys(record).length;
    console.log(
        `Done: ${count(banner.patterns)} banner patterns, ${count(mobs)} mob faces, ${count(ui)} UI sprites, ` +
            `${count(grounds) + count(extras)} textures, ${count(fallbacks.blocks)} block and ${count(fallbacks.items)} item fallbacks, ` +
            `${count(sounds)} sounds → ${relative(ROOT, PUBLIC_DIR)}`,
    );
}

await main();
