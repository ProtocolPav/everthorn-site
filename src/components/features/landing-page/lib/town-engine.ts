import { daylightAt } from "@/components/features/landing-page/config/town-sky.ts";
import { TOWN_CENTRE } from "@/components/features/landing-page/config/town-spots.ts";
import { loadPlacedBlocks, placedKey, savePlacedBlocks, type PlacedBlocks } from "@/components/features/landing-page/lib/placed-blocks.ts";
import { writeActors, writeClouds } from "@/components/features/landing-page/lib/town-actors.ts";
import { AIR, blockId, TOWN_BLOCKS } from "@/components/features/landing-page/lib/town-blocks.ts";
import type { TownData } from "@/components/features/landing-page/lib/town-build.ts";
import { cameraFor, mixShots, rayThrough, type Camera, type Shot } from "@/components/features/landing-page/lib/town-camera.ts";
import { castRay, cellIndex, GRID, inGrid, TownGrid, type Cell, type TownHit } from "@/components/features/landing-page/lib/town-grid.ts";
import { clamp, mix, normalize, smooth } from "@/components/features/landing-page/lib/town-math.ts";
import { meshCells, QuadWriter } from "@/components/features/landing-page/lib/town-mesh.ts";
import { TownRenderer } from "@/components/features/landing-page/lib/town-renderer.ts";

export type BuildEvent = { kind: "placed"; count: number } | { kind: "broken"; count: number } | { kind: "protected" };

export interface TownFrame {
    camera: Camera;
    /** The time of day being shown, see `Shot.hour`. */
    hour: number;
}

interface TownOptions {
    canvas: HTMLCanvasElement;
    atlas: HTMLImageElement;
    data: TownData;
    /** No idle movement: draw a still town and cut between shots. */
    still: boolean;
    onFrame: (frame: TownFrame) => void;
    onBuild: (event: BuildEvent) => void;
}

const LOAD_SECONDS = 2.3;
const LOAD_SPAN = 0.16;
const HOUSE_SPAN = 0.07;
const FAR_AWAY = 1e6;

/** Runs the block town: the camera, the clock, the blocks visitors place, and one draw per frame. */
export class TownEngine {
    private readonly options: TownOptions;
    private readonly renderer: TownRenderer;
    private readonly grid: TownGrid;
    private readonly actors = new QuadWriter(6000);
    private readonly clouds = new QuadWriter(256);
    private readonly placed: PlacedBlocks;

    private view: Shot | null = null;
    private goal: Shot | null = null;
    private camera: Camera | null = null;
    private house = 0;
    private houseGoal = 0;
    private atPlot = false;

    private pointer: [number, number] | null = null;
    private lean: [number, number] = [0, 0];
    private aimed: TownHit | null = null;

    private time = 0;
    private loaded = 0;
    private last = 0;
    private frameId = 0;
    private scale: number;
    private slowFrames = 0;

    constructor(options: TownOptions) {
        this.options = options;
        const small = Math.min(window.innerWidth, window.innerHeight) < 600;
        this.renderer = new TownRenderer(options.canvas, options.atlas, options.data, small ? 1024 : 2048);
        this.grid = new TownGrid(options.data.ids);
        this.scale = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2);
        this.placed = loadPlacedBlocks();
        if (options.still) this.loaded = LOAD_SECONDS * 2;
        this.meshPlaced();
        this.resize();
    }

    get placedCount(): number {
        return this.placed.size;
    }

    resize() {
        const { canvas } = this.options;
        const width = Math.max(1, Math.round(canvas.clientWidth * this.scale));
        const height = Math.max(1, Math.round(canvas.clientHeight * this.scale));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        this.redraw();
    }

    /** Where the camera should be; it glides there. */
    lookAt(shot: Shot, { house, atPlot }: { house: number; atPlot: boolean }) {
        this.goal = shot;
        this.houseGoal = house;
        // Moving between the two halves of the page happens out of sight, so there is nothing to glide past.
        if (atPlot !== this.atPlot) {
            this.atPlot = atPlot;
            this.view = shot;
            this.house = house;
        }
        this.redraw();
    }

    /** The pointer in screen units, -1 to 1 with y up, or null when it leaves. */
    point(at: [number, number] | null) {
        this.pointer = at;
        this.redraw();
    }

    start() {
        if (this.frameId) return;
        this.last = performance.now();
        this.frameId = requestAnimationFrame(this.tick);
    }

    stop() {
        cancelAnimationFrame(this.frameId);
        this.frameId = 0;
    }

    dispose() {
        this.stop();
        this.renderer.dispose();
    }

    private redraw() {
        if (this.options.still && !this.frameId) this.frameId = requestAnimationFrame(this.tick);
    }

    private readonly tick = (now: number) => {
        const still = this.options.still;
        const step = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.frameId = still ? 0 : requestAnimationFrame(this.tick);
        if (!this.goal) return;
        if (!still) {
            this.time += step;
            this.loaded += step;
            this.watchSpeed(step);
        }
        this.move(still ? 1 : 1 - Math.exp(-step * 5.5), still ? 1 : 1 - Math.exp(-step * 9));
        this.draw();
    };

    /** Drops the resolution a step when a device can't keep up. */
    private watchSpeed(step: number) {
        if (this.loaded < LOAD_SECONDS + 1 || this.scale <= 1) return;
        this.slowFrames = step > 1 / 38 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
        if (this.slowFrames < 40) return;
        this.slowFrames = 0;
        this.scale = Math.max(1, this.scale - 0.5);
        this.resize();
    }

    private move(glide: number, build: number) {
        this.view = this.view && !this.options.still ? mixShots(this.view, this.goal!, glide) : this.goal!;
        this.house = mix(this.house, this.houseGoal, build);
        const [x, y] = this.pointer ?? [0, 0];
        this.lean = [mix(this.lean[0], x, glide * 0.6), mix(this.lean[1], y, glide * 0.6)];
    }

    private draw() {
        const { canvas, data, onFrame, still } = this.options;
        const view = this.view!;
        const lean = still ? [0, 0] : this.lean;
        const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
        // While loading, the camera swings in from a little further round.
        const arrive = 1 - (1 - clamp(this.loaded / (LOAD_SECONDS + 0.6))) ** 3;
        const camera = cameraFor({ ...view, yaw: view.yaw + lean[0] * 5 - (1 - arrive) * 24, pitch: view.pitch - lean[1] * 2.5 + (1 - arrive) * 9 }, aspect);
        this.camera = camera;
        this.aimed = this.pointer && !still ? this.aim(this.pointer) : null;

        const presence = smooth((this.loaded - LOAD_SECONDS * 0.82) * 2.5);
        const party = this.atPlot ? smooth((this.house - 0.93) * 14) : smooth((view.hour - 2.35) * 2.2);
        writeActors(this.actors, {
            time: this.time,
            light: data.light,
            presence,
            housewarming: this.atPlot ? this.house : null,
            facing: view.yaw,
            party: still ? 0 : party,
            outline: this.aimed?.cell ?? null,
        });
        writeClouds(this.clouds, this.time, presence, smooth((view.hour - 0.35) * 3));
        this.renderer.update("actors", this.actors.view(), this.actors.quads);
        this.renderer.update("clouds", this.clouds.view(), this.clouds.quads);

        this.renderer.draw({
            camera: camera.matrix,
            daylight: daylightAt(view.hour),
            time: this.time,
            town: { clock: this.loaded >= LOAD_SECONDS * 1.3 ? FAR_AWAY : (this.loaded / LOAD_SECONDS) * (1 + LOAD_SPAN), span: LOAD_SPAN, drop: 9 },
            house: { clock: this.atPlot ? this.house * (1 + HOUSE_SPAN) : -1, span: HOUSE_SPAN, drop: 7 },
            placed: { clock: this.loaded < LOAD_SECONDS ? -1 : still ? FAR_AWAY : this.time, span: 0.2, drop: 0 },
        });
        onFrame({ camera, hour: view.hour });
    }

    private isFilled = (x: number, y: number, z: number): boolean => {
        if (this.placed.has(placedKey([x, y, z]))) return true;
        const ids = this.atPlot && this.house > 0.98 ? this.options.data.housedIds : this.options.data.ids;
        return ids[cellIndex(x, y, z)] !== AIR;
    };

    private aim(at: [number, number]): TownHit | null {
        if (!this.camera || this.loaded < LOAD_SECONDS) return null;
        const direction = normalize(rayThrough(this.camera, at));
        const hit = castRay(this.camera.eye, direction, this.isFilled, 900);
        if (!hit) return null;
        // Plants give way to whatever is placed on them, like in the game.
        const target = TOWN_BLOCKS[this.grid.get(...hit.cell)];
        const replaces = target.shape === "cross" && !this.placed.has(placedKey(hit.cell));
        return replaces ? { cell: hit.cell, before: hit.cell } : hit;
    }

    /** Places a block where the visitor clicked. */
    build(at: [number, number], block: string) {
        const hit = this.aim(at);
        if (hit && inGrid(...hit.before)) this.put(hit.before, block);
    }

    /** Places a block somewhere sensible, for people who don't use a pointer. */
    buildAnywhere(block: string) {
        for (let attempt = 0; attempt < 40; attempt++) {
            const x = Math.round(TOWN_CENTRE.x + (Math.random() - 0.5) * 44);
            const z = Math.round(TOWN_CENTRE.z + (Math.random() - 0.5) * 44);
            let y = GRID.y - 2;
            while (y > 0 && !this.isFilled(x, y, z)) y--;
            if (y > 0 && y < 34) return this.put([x, y + 1, z], block);
        }
    }

    private put(cell: Cell, block: string) {
        this.placed.set(placedKey(cell), { cell, id: blockId(block), at: this.time });
        this.meshPlaced();
        savePlacedBlocks(this.placed);
        this.options.onBuild({ kind: "placed", count: this.placed.size });
        this.redraw();
    }

    /** Takes back a block the visitor placed. Everyone else's stay where they are. */
    remove(at: [number, number]) {
        const hit = this.aim(at);
        if (!hit) return;
        if (!this.placed.delete(placedKey(hit.cell))) {
            this.options.onBuild({ kind: "protected" });
            return;
        }
        this.meshPlaced();
        savePlacedBlocks(this.placed);
        this.options.onBuild({ kind: "broken", count: this.placed.size });
        this.redraw();
    }

    private meshPlaced() {
        const grid = this.grid.clone();
        for (const { cell, id } of this.placed.values()) grid.set(...cell, id);
        const mesh = meshCells(
            {
                grid,
                light: this.options.data.light,
                birthOf: (...cell) => this.placed.get(placedKey(cell))?.at ?? 0,
                covers: (x, y, z) => grid.isSolid(x, y, z),
            },
            [...this.placed.values()].map(({ cell }) => cell),
        );
        this.renderer.update("placed", mesh.view(), mesh.quads);
    }
}
