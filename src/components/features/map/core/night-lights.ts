import { CELL, CELLS, WORLD_START, findTowns, gatherLight, lampLight, placeLamps, type Density, type Lamp } from "@/components/features/map/lib/light-map.ts";

/** What's drawn, in blocks, and how many px one block is. */
export interface LightView {
    left: number;
    top: number;
    scale: number;
}

/** Small, because shrinking a large picture to a few px makes it rough. Enlarging this one keeps it smooth. */
const SPRITE = 24;
/** The light of a lamp from its middle to its edge. It gets redder on the way, and most of it stays close. */
const COLOURS: Record<Lamp["kind"], [middle: string, edge: string]> = {
    amber: ["255 204 138", "255 138 58"],
    warm: ["255 224 182", "255 164 88"],
    cool: ["206 232 255", "120 170 235"],
};
/**
 * The light of all lamps of a town together: a deep orange at its edge, and paler and brighter in the middle. It lies on
 * the ground, and a little of it shines by itself, as dark ground stays dark however well it's lit.
 */
const GLOW = { edge: [255, 128, 58], middle: [255, 204, 138], strength: 0.85, shine: 0.24 };
/** A lamp that's seen itself: its size as a share of its reach. Soft, or it would look like a stray bright pixel. */
const POINT = { size: 0.7, opacity: 0.7 };
/** The others only light the ground a little more. With all of them seen, a town is full of specks. */
const OTHERS = 0.45;
/** From afar, light never gets smaller than this many px. Any smaller and it's a hard speck too. */
const SMALLEST = 5;

interface Sprites {
    pool: HTMLCanvasElement;
    core: HTMLCanvasElement;
}

function makeCanvas(width: number, height: number) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [width, height];
    return canvas;
}

function makeSprite(stops: [at: number, colour: string, opacity: number][]) {
    const canvas = makeCanvas(SPRITE, SPRITE);
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    const middle = SPRITE / 2;
    const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    for (const [at, colour, opacity] of stops) gradient.addColorStop(at, `rgb(${colour} / ${opacity})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, SPRITE, SPRITE);
    return canvas;
}

function makeSprites([middle, edge]: [string, string]): Sprites {
    return {
        pool: makeSprite([
            [0, middle, 0.95],
            [0.14, middle, 0.74],
            [0.32, edge, 0.4],
            [0.6, edge, 0.13],
            [1, edge, 0],
        ]),
        core: makeSprite([
            [0, "255 250 236", 1],
            [0.16, middle, 0.85],
            [0.38, edge, 0.26],
            [1, edge, 0],
        ]),
    };
}

/** Every lamp of the Overworld. */
export class NightLights {
    private readonly lamps: Lamp[];
    private readonly glow: HTMLCanvasElement | null;
    private readonly sprites = {
        amber: makeSprites(COLOURS.amber),
        warm: makeSprites(COLOURS.warm),
        cool: makeSprites(COLOURS.cool),
    };

    constructor(density: Density | null, builds: number[][]) {
        const towns = density && findTowns(density, builds);
        this.lamps = placeLamps(density, towns, builds);
        this.glow = paintGlow(gatherLight(this.lamps));
    }

    /** Draws the light on the ground and the lamps themselves, when so many `lights` are on. */
    draw(pools: CanvasRenderingContext2D, cores: CanvasRenderingContext2D, view: LightView, lights: number) {
        const side = CELLS * CELL * view.scale;
        const [x, y] = [(WORLD_START - view.left) * view.scale, (WORLD_START - view.top) * view.scale];
        if (this.glow) {
            pools.globalAlpha = lights * GLOW.strength;
            pools.drawImage(this.glow, x, y, side, side);
            cores.globalAlpha = lights * GLOW.shine;
            cores.drawImage(this.glow, x, y, side, side);
        }
        this.drawLamps(pools, cores, view, lights);
        pools.globalAlpha = cores.globalAlpha = 1;
    }

    private drawLamps(pools: CanvasRenderingContext2D, cores: CanvasRenderingContext2D, { left, top, scale }: LightView, lights: number) {
        const { width, height } = pools.canvas;
        for (const lamp of this.lamps) {
            const [x, y, reach] = [(lamp.x - left) * scale, (lamp.z - top) * scale, Math.max(SMALLEST, lamp.reach * scale)];
            // They can't get smaller, so from afar they get fainter instead, or they would pile up
            const faint = Math.min(1, (lamp.reach * scale) / SMALLEST);
            if (x < -reach || y < -reach || x > width + reach || y > height + reach) continue;
            const light = lampLight(lamp, lights) * lamp.strength;
            if (light <= 0) continue;
            const { pool, core } = this.sprites[lamp.kind];
            pools.globalAlpha = faint * light * (lamp.isPoint ? 1 : OTHERS);
            pools.drawImage(pool, x - reach, y - reach, reach * 2, reach * 2);
            if (!lamp.isPoint) continue;
            cores.globalAlpha = faint * light * POINT.opacity;
            const size = reach * POINT.size;
            cores.drawImage(core, x - size, y - size, size * 2, size * 2);
        }
    }
}

function paintGlow(light: Float32Array) {
    const canvas = makeCanvas(CELLS, CELLS);
    const context = canvas.getContext("2d");
    if (!context) return null;
    const pixels = context.createImageData(CELLS, CELLS);
    light.forEach((share, i) => {
        const colour = GLOW.edge.map((part, k) => part + (GLOW.middle[k] - part) * share);
        pixels.data.set([...colour, share * 255], i * 4);
    });
    context.putImageData(pixels, 0, 0);
    return canvas;
}
