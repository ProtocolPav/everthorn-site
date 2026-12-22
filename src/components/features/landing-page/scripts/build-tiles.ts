/**
 * Packs the block town's tiles into one image: `bun run build:town-tiles`.
 *
 * Some tiles are the game's own textures, kept in `scripts/tiles/`. The rest are
 * painted here, so grass, leaves, water and people have Everthorn's colours.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

import {
    ATLAS_COLUMNS, COPIED_TILES, PASTELS, PEOPLE_LOOKS, TILE_NAMES, TILE_SIZE, type PaintedTile, type TileName,
} from "../config/town-tiles.ts";

type Rgba = [number, number, number, number];
type Painter = (x: number, y: number, random: () => number) => Rgba | string | null;

const S = TILE_SIZE;
const CLEAR: Rgba = [0, 0, 0, 0];

function hex(value: string, alpha = 255): Rgba {
    const n = Number.parseInt(value.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
}

function shade(value: string, amount: number): Rgba {
    const [r, g, b, a] = hex(value);
    const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * amount)));
    return [f(r), f(g), f(b), a];
}

/** The same "random" numbers on every run, so repacking doesn't change tiles nobody touched. */
function seeded(seed: number) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function pick(random: () => number, colours: string[]): string {
    return colours[Math.floor(random() * colours.length)];
}

const GRASS = ["#7cc24f", "#74b948", "#86cc58", "#6bae41", "#7cc24f", "#8fd35f"];
const DIRT = ["#8a6244", "#79533a", "#966c4a", "#6b4932", "#8a6244"];
const PATH = ["#c9a56b", "#bd9860", "#d3b27a", "#b38e57", "#c9a56b"];

function leaves(colours: string[], gap: string): Painter {
    return (_x, _y, random) => (random() < 0.13 ? gap : pick(random, colours));
}

function planks(base: string, seams: number[]): Painter {
    return (x, y, random) => {
        if (seams.includes(y)) return shade(base, 0.62);
        return shade(base, 0.9 + random() * 0.16 + (x % 7 === 0 ? -0.04 : 0));
    };
}

const painters: Record<PaintedTile, Painter> = {
    grass_top: (_x, _y, random) => pick(random, GRASS),
    grass_side: (x, y, random) => (y < 3 + ((x * 7) % 3) - (x % 5 === 0 ? 1 : 0) ? pick(random, GRASS) : pick(random, DIRT)),
    path_top: (_x, _y, random) => pick(random, PATH),
    path_side: (_x, y, random) => (y < 3 ? pick(random, PATH) : pick(random, DIRT)),
    leaves_oak: leaves(["#4f9a3a", "#5cab44", "#459033", "#68b84f"], "#2f6b27"),
    leaves_birch: leaves(["#8fbf4b", "#9fcc58", "#82b342", "#b0d869"], "#5d8a30"),
    leaves_spruce: leaves(["#3a7350", "#448059", "#326648", "#4f8d64"], "#234a35"),
    leaves_cherry: leaves(["#f7b6d6", "#ffc9e2", "#ee9fc6", "#ffdcec"], "#cf7aa8"),
    log_birch: (x, y, random) => {
        const mark = (y % 6 === 2 && (x + y) % 9 < 5) || (y % 6 === 5 && (x * 3 + y) % 11 < 3);
        return mark ? "#3b3a36" : shade("#e2dfd3", 0.92 + random() * 0.1);
    },
    log_cherry: (x, _y, random) => shade(x % 5 === 1 ? "#33202b" : "#4c303e", 0.88 + random() * 0.24),
    log_top: (x, y, random) => {
        const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        if (ring > 6.6) return shade("#5f4a2c", 0.85 + random() * 0.25);
        return shade(Math.floor(ring) % 2 ? "#b8945f" : "#a38050", 0.94 + random() * 0.1);
    },
    lantern: (x, y) => {
        const edge = x < 3 || x > 12 || y < 2 || y > 13;
        if (edge) return "#3a3d4c";
        if (x < 5 || x > 10 || y < 4 || y > 11) return "#ffb347";
        return y < 8 ? "#fff2b8" : "#ffd873";
    },
    lantern_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 4 ? "#3a3d4c" : "#565a6e"),
    glass: (x, y) => {
        if (x === 0 || y === 0 || x === S - 1 || y === S - 1) return "#dff3fb";
        return (x + y) % 11 < 2 && x > 2 && y > 2 && x < 13 && y < 13 ? "#c4e6f5" : "#8fc4dd";
    },
    window_lit: (x, y) => {
        if (x === 0 || y === 0 || x === S - 1 || y === S - 1 || x === 7 || x === 8 || y === 7 || y === 8) return "#5b4025";
        return (x + y) % 9 < 2 ? "#fff1c2" : "#ffd88a";
    },
    water: (x, y, random) => {
        const wave = Math.sin((x + Math.sin(y * 0.8) * 2) * 0.8) + Math.sin((y + x * 0.5) * 0.8);
        if (wave > 1.35) return hex("#9fe0f5", 215);
        return [...(shade("#3f9fd6", 0.94 + random() * 0.1).slice(0, 3) as [number, number, number]), 200];
    },
    waterfall: (x, _y, random) => {
        const streak = (x * 5) % 7;
        if (streak < 2) return hex("#d9f5ff", 225);
        return [...(shade("#5bb5e4", 0.92 + random() * 0.14).slice(0, 3) as [number, number, number]), 205];
    },
    door_lower: (x, y, random) => {
        if (x === 0 || x === 15 || y === 15 || x === 7 || x === 8) return "#5e4526";
        if (x === 12 && y === 2) return "#d9d9d9";
        return shade("#a07b45", 0.9 + random() * 0.14);
    },
    sign: planks("#c59a5f", [0, 5, 10, 15]),
    notices: (x, y, random) => {
        const papers: [number, number, number, number, string][] = [
            [1, 2, 5, 7, "#f7efd8"], [7, 1, 11, 5, "#ffd9c4"], [12, 3, 14, 8, "#d4f4ff"], [2, 9, 6, 14, "#d4ffd4"], [8, 7, 13, 13, "#f7efd8"],
        ];
        const paper = papers.find(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
        if (!paper) return shade("#7b5a34", 0.88 + random() * 0.18);
        if (y === paper[1] && x === Math.floor((paper[0] + paper[2]) / 2)) return "#d93636";
        return y > paper[1] + 1 && y < paper[3] && (y - paper[1]) % 2 === 0 && x > paper[0] && x < paper[2] ? shade(paper[4], 0.62) : paper[4];
    },
    hay_side: (x, y, random) => {
        if (y === 4 || y === 5 || y === 11 || y === 12) return shade("#b5522e", 0.9 + random() * 0.2);
        return shade(x % 3 === 0 ? "#c79a24" : "#e3bb3b", 0.9 + random() * 0.16);
    },
    hay_top: (x, y, random) => shade((x + y) % 4 === 0 ? "#b98a1c" : "#e3bb3b", 0.9 + random() * 0.16),
    farmland: (_x, y, random) => shade(y % 4 === 0 ? "#40291a" : "#5d3d28", 0.9 + random() * 0.2),
    wheat: (x, y, random) => {
        const height = 2 + ((x * 11) % 5);
        if (x % 2 === 1 || y < height) return CLEAR;
        return y < height + 6 ? shade("#e8c24a", 0.86 + random() * 0.24) : shade("#a5a83e", 0.86 + random() * 0.24);
    },
    barrel_side: (x, y, random) => (y === 2 || y === 13 ? "#4c4f5b" : shade(x % 5 === 0 ? "#6d4c2a" : "#96703f", 0.9 + random() * 0.16)),
    barrel_top: (x, y, random) => {
        const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        return ring > 6 ? "#6d4c2a" : shade(y % 5 === 0 ? "#7a5730" : "#a57d48", 0.9 + random() * 0.14);
    },
    chest_front: (x, y, random) => {
        if (x === 0 || y === 0 || x === 15 || y === 15 || y === 6) return "#3f2a14";
        if (x > 6 && x < 9 && y > 4 && y < 9) return "#d8d8d8";
        return shade("#a9772f", 0.9 + random() * 0.16);
    },
    chest_side: (x, y, random) => (x === 0 || y === 0 || x === 15 || y === 15 || y === 6 ? "#3f2a14" : shade("#a9772f", 0.9 + random() * 0.16)),
    tulip: (x, y) => {
        if (y > 7 && (x === 7 || x === 8)) return "#4b9440";
        if (y > 10 && (x === 5 || x === 10)) return "#5aa84c";
        if (y >= 3 && y <= 7 && x >= 5 && x <= 10) return y === 3 && x % 2 === 0 ? CLEAR : x < 7 ? "#ff9ccb" : "#ffb9dc";
        return CLEAR;
    },
    lily: (x, y) => {
        const r = Math.hypot(x - 7.5, y - 7.5);
        return r < 6.6 && !(y < 8 && Math.abs(x - 7.5) < 1.2) ? (r > 5.2 ? "#3c7f38" : "#58a84c") : CLEAR;
    },
    cloud: () => "#ffffff",
    smoke: (_x, _y, random) => shade("#d8d4de", 0.92 + random() * 0.1),
    ember: () => "#ffd98a",
    crafting_top: (x, y, random) => (x === 0 || y === 0 || x === 15 || y === 15 || x % 5 === 0 || y % 5 === 0 ? "#6b4424" : shade("#c99a5a", 0.92 + random() * 0.12)),
    crafting_side: (x, y, random) => {
        if (y < 3) return shade("#8a5a30", 0.9 + random() * 0.14);
        if ((x === 4 || x === 11) && y > 4 && y < 12) return "#d8d8d8";
        return shade(x === 0 || x === 15 ? "#6b4424" : "#a9804a", 0.9 + random() * 0.16);
    },
    sail: (x, y, random) => (x % 5 === 0 || y % 5 === 0 ? "#7a5730" : shade("#fbf3e0", 0.94 + random() * 0.08)),
    tall_grass: (x, y, random) => {
        const height = 3 + ((x * 7) % 8);
        return x % 3 === 1 || y < height ? CLEAR : shade("#74b948", 0.8 + random() * 0.35);
    },
    berries: (x, y, random) => {
        if ((x === 5 || x === 6) && (y === 7 || y === 8)) return "#ffb03a";
        if ((x === 10 || x === 11) && (y === 11 || y === 12)) return "#ffc95c";
        return Math.abs(x - 8 - Math.sin(y) * 2) < 1.5 + random() * 2 ? shade("#5a8a35", 0.8 + random() * 0.4) : CLEAR;
    },
};

function paintPastel(index: number): Painter {
    return (x, y, random) => shade(PASTELS[index], (y + (x >> 2)) % 4 === 0 ? 0.93 : 0.96 + random() * 0.06);
}

/** People are painted at the game's skin scale, 8 pixels to a head, so each skin pixel is 2×2 here. */
function paintPerson(part: string, index: number): Painter {
    const look = PEOPLE_LOOKS[index];
    return (x, y) => {
        const px = x >> 1;
        const py = y >> 1;
        const grain = 0.96 + (((px * 5 + py * 3) % 4) / 4) * 0.08;
        if (part === "hair") return shade(look.hair, grain);
        if (part === "legs") return shade(py > 5 ? "#3a332e" : look.legs, grain);
        if (part === "shirt") return shade(PASTELS[index], py === 7 ? 0.78 : grain);
        if (part === "arm") return shade(py > 4 ? look.skin : PASTELS[index], grain);
        // The face: a fringe, two eyes and a small smile.
        if (py < 2 || (py === 2 && (px === 0 || px === 7))) return shade(look.hair, grain);
        if (py === 4 && (px === 1 || px === 6)) return "#ffffff";
        if (py === 4 && (px === 2 || px === 5)) return look.eyes;
        if (py === 6 && px > 2 && px < 5) return shade(look.skin, 0.66);
        return shade(look.skin, grain);
    };
}

function painterFor(name: TileName): Painter {
    const [part, index] = name.split(/_(?=\d+$)/);
    if (part === "pastel") return paintPastel(Number(index));
    if (index !== undefined) return paintPerson(part, Number(index));
    return painters[name as PaintedTile];
}

const rows = Math.ceil(TILE_NAMES.length / ATLAS_COLUMNS);
const atlas = new PNG({ width: ATLAS_COLUMNS * S, height: rows * S });
const copied = new Set<string>(COPIED_TILES);

TILE_NAMES.forEach((name, layer) => {
    const left = (layer % ATLAS_COLUMNS) * S;
    const top = Math.floor(layer / ATLAS_COLUMNS) * S;

    if (copied.has(name)) {
        const tile = PNG.sync.read(readFileSync(join(import.meta.dirname, "tiles", `${name}.png`)));
        PNG.bitblt(tile, atlas, 0, 0, S, S, left, top);
        return;
    }

    const random = seeded(layer * 7919 + 17);
    const paint = painterFor(name);
    for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
            const colour = paint(x, y, random) ?? CLEAR;
            atlas.data.set(typeof colour === "string" ? hex(colour) : colour, ((top + y) * atlas.width + left + x) * 4);
        }
    }
});

const out = join(import.meta.dirname, "../../../../../public/landing/town-tiles.png");
writeFileSync(out, PNG.sync.write(atlas));
console.log(`Packed ${TILE_NAMES.length} tiles into ${out}`);
