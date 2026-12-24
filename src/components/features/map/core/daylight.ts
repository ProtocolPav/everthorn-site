import type RenderEvent from "ol/render/Event";

import { COARSE, NightLights } from "@/components/features/map/core/night-lights.ts";
import { isPlainDay, skyAt, ticksBetween, tintColour, type Sky } from "@/components/features/map/lib/daylight.ts";
import type { Mood } from "@/components/features/map/lib/effects.ts";
import { dayOf, moonLight } from "@/components/features/map/lib/days.ts";
import { CELL, CELLS, WORLD_START, type Density, type Tones } from "@/components/features/map/lib/light-map.ts";

/** The sky follows the picked time with this delay, so a jump becomes a short sunrise or sunset. */
const GLIDE_SECONDS = 0.22;
/** Closer than this many ticks is there. */
const ARRIVED = 4;
/** The time for about two thirds of a mood to come or go. */
const MOOD_SECONDS = 0.9;
/** How often a running time moves on. The light flows in between. */
const RUN_MS = 250;
const TICKS_PER_SECOND = 20;
/**
 * The light is drawn on a small picture of its own, with whole blocks for each px, and then scaled up over the ground.
 * This is the most screen px one of its px may cover less than, from afar: the fewer there are, the faster it is.
 */
const SHRINK = 1.5;
/** Seen closer than this many blocks per px, every block has its own light. */
const CLOSE = 0.75;
/** Red light on green grass is only brown. So in a season some of its colour also lies over the ground. */
const GLOW_SHARE = 0.28;

/** The map's own background (`bg-gray-950`), for places without ground. */
const VOID = "#030712";

/** A part of the canvas, in device px: left, top, width, height. */
type Box = readonly [number, number, number, number];

/** How the picture of the light lies on the canvas. It follows the blocks of the world, so the light does too. */
interface Fit {
    /** Device px for each of its px, and where the canvas starts on it. */
    size: number;
    x: number;
    y: number;
    /** Whether its steps are seen. From afar they would only look rough. */
    isBlocky: boolean;
}

function sized(canvas = document.createElement("canvas"), width: number, height: number) {
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
    return canvas;
}

/**
 * The time of day over a map's ground: a tint, and light in the towns. It never touches pins, names or borders.
 *
 * Times are in ticks since the start of the world, like in the game. It takes any time at any moment and flows there
 * the short way round: another day starts at once, only the time of day flows.
 */
export class Daylight {
    /** Draws the map again. */
    redraw?: () => void;
    /** Goes up with every change that can be seen. */
    version = 0;
    /** The time that was picked. */
    private target: number;
    /** The time that can be seen, on its way there. */
    private seen: number;
    private sky: Sky;
    /** A special light, and how much of it there is. It stays while it fades away. */
    private mood: Mood | null = null;
    private hasMood = false;
    private moodShare = 0;
    private asksForTowns = false;
    private running: { pace: number; isLive: boolean; timer: ReturnType<typeof setInterval> } | null = null;
    private readonly listeners = new Set<() => void>();
    private builds: number[][] = [];
    private density: Density | null = null;
    /** The colours of a season. */
    private tones?: Tones;
    /** Made when it first gets dark. */
    private lights: NightLights | null = null;
    /** The light the ground was last drawn with, as text. */
    private shownLook = "";
    private frame = 0;
    private lastStep = 0;
    /** What the ground is multiplied by: the tint with the light of the lamps in it. */
    private light?: HTMLCanvasElement;
    /** Only the light of the lamps, for a season with colours. */
    private glow?: HTMLCanvasElement;

    constructor(time: number) {
        this.target = this.seen = time;
        this.sky = this.skyNow();
    }

    /** The colour of the light right now, also while it changes. */
    get tint() {
        return this.sky.tint;
    }

    /** The time that can be seen right now, also while it changes. */
    get time() {
        return this.seen;
    }

    /** How much faster than in the game the time runs by itself. 0 when it stands still. */
    get pace() {
        return this.running?.pace ?? 0;
    }

    /** Whether it follows a clock, which would undo any other time. */
    get isLive() {
        return this.running?.isLive ?? false;
    }

    /**
     * Lets the time run by itself, `pace` times as fast as in the game. 0 stops it. With a `clock` it always shows what
     * that says.
     */
    run(pace: number, clock?: () => number) {
        if (this.running) clearInterval(this.running.timer);
        this.running = null;
        if (pace > 0) {
            const next = clock ?? (() => this.target + (TICKS_PER_SECOND * pace * RUN_MS) / 1000);
            this.running = { pace, isLive: Boolean(clock), timer: setInterval(() => this.setTime(next()), RUN_MS) };
            this.setTime(next());
        }
        this.listeners.forEach((listener) => listener());
    }

    private skyNow() {
        const sky = skyAt(this.seen, moonLight(dayOf(this.seen)));
        if (!this.mood || this.moodShare === 0) return sky;
        const share = this.moodShare * sky.lights;
        const mix = (part: 0 | 1 | 2) => sky.tint[part] + (this.mood!.tint[part] - sky.tint[part]) * share;
        return { ...sky, tint: [mix(0), mix(1), mix(2)] } satisfies Sky;
    }

    /** Another light over everything, or the usual one again. */
    setMood(mood?: Mood) {
        this.hasMood = Boolean(mood);
        if (mood) this.mood = mood;
        this.start();
    }

    /** Something looks for the towns, also by day. */
    askForTowns() {
        if (this.asksForTowns) return;
        this.asksForTowns = true;
        this.listeners.forEach((listener) => listener());
    }

    /** Whether it has to be known by now where the towns are. */
    readonly needsTowns = () => this.asksForTowns || skyAt(this.target).lights > 0;

    /** These work with React's `useSyncExternalStore`. */
    readonly getTime = () => this.target;
    readonly getPace = () => this.pace;
    readonly subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    /** Where there are builds, as Minecraft `[x, z]`. */
    setBuilds(builds: number[][]) {
        this.builds = builds;
        this.lights = null;
        this.showChange();
    }

    /** How densely the world is built. Until this is known, only the pins have some light. */
    setDensity(density: Density) {
        this.density = density;
        this.lights = null;
        this.showChange();
    }

    /** The colours of the towns' lights in a season. Without any, they're warm as always. */
    setTones(tones?: Tones) {
        if (tones === this.tones) return;
        this.tones = tones;
        this.lights = null;
        this.showChange();
    }

    /** How brightly each cell of the towns is lit, once that's known. */
    get towns() {
        if (!this.density) return null;
        this.lights ??= new NightLights(this.density, this.builds, this.tones);
        return this.lights.light;
    }

    readonly townAt = (x: number, z: number) => {
        const [column, row] = [x, z].map((at) => Math.floor((at - WORLD_START) / CELL));
        const isOnIt = Math.min(column, row) >= 0 && Math.max(column, row) < CELLS;
        return (isOnIt && this.towns?.[row * CELLS + column]) || 0;
    };

    private showChange() {
        this.version++;
        this.redraw?.();
    }

    setTime(time: number) {
        if (time === this.target) return;
        this.target = time;
        this.listeners.forEach((listener) => listener());
        this.start();
    }

    /** Lets the light flow to where it should be. */
    private start() {
        if (this.frame) return;
        this.lastStep = performance.now();
        this.frame = requestAnimationFrame(this.step);
    }

    private readonly step = (now: number) => {
        const seconds = Math.min(0.1, Math.max(0, now - this.lastStep) / 1000);
        this.lastStep = now;
        const left = ticksBetween(this.seen, this.target);
        const isThere = Math.abs(left) < ARRIVED;
        this.seen = isThere ? this.target : this.target - left * Math.exp(-seconds / GLIDE_SECONDS);
        const wanted = this.hasMood ? 1 : 0;
        const hasArrived = Math.abs(wanted - this.moodShare) < 0.01;
        this.moodShare = hasArrived ? wanted : wanted + (this.moodShare - wanted) * Math.exp(-seconds / MOOD_SECONDS);
        this.sky = this.skyNow();
        // The time always runs, but its light changes slowly. Drawing the ground again only makes sense when that can be seen
        const look = [...this.sky.tint.map(Math.round), Math.round(this.sky.lights * 100)].join();
        if (look !== this.shownLook) this.showChange();
        this.shownLook = look;
        this.frame = isThere && hasArrived ? 0 : requestAnimationFrame(this.step);
    };

    /** Puts the light over the ground that has just been drawn: all of it, or only these parts. */
    shade(event: RenderEvent, parts?: Box[]) {
        const context = event.context as CanvasRenderingContext2D;
        const { canvas } = context;
        const drawn = this.drawLight(event);
        if (!drawn) return;
        const { light, glow, fit } = drawn;
        context.save();
        context.globalAlpha = 1;
        if (!parts) {
            // Multiplying with nothing would leave the bare tint there
            context.globalCompositeOperation = "destination-over";
            context.fillStyle = VOID;
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.globalCompositeOperation = "multiply";
        context.imageSmoothingEnabled = !fit.isBlocky;
        const put = (picture: HTMLCanvasElement) => {
            for (const [left, top, width, height] of parts ?? [[0, 0, canvas.width, canvas.height]]) {
                context.drawImage(picture, fit.x + left / fit.size, fit.y + top / fit.size, width / fit.size, height / fit.size, left, top, width, height);
            }
        };
        put(light);
        if (glow) {
            context.globalCompositeOperation = "source-over";
            context.globalAlpha = GLOW_SHARE;
            put(glow);
        }
        context.restore();
    }

    private drawLight({ context: target, frameState }: RenderEvent): { light: HTMLCanvasElement; glow?: HTMLCanvasElement; fit: Fit } | null {
        if (!frameState || isPlainDay(this.sky)) return null;
        const { canvas } = target as CanvasRenderingContext2D;
        const { center, resolution } = frameState.viewState;
        const [west, north] = [
            center[0] - (frameState.size[0] / 2) * resolution,
            // The view counts north upwards, Minecraft counts it down
            -center[1] - (frameState.size[1] / 2) * resolution,
        ];
        /** Blocks for each px of the light. */
        const step = resolution < CLOSE ? 1 : Math.max(COARSE, 2 ** Math.ceil(Math.log2(resolution * SHRINK)));
        const [left, top] = [west, north].map((edge) => Math.floor(edge / step) * step);
        const size = (frameState.pixelRatio / resolution) * step;
        const fit = { size, x: (west - left) / step, y: (north - top) / step, isBlocky: step <= COARSE && resolution <= 1.5 };
        const [width, height] = [Math.ceil(canvas.width / size) + 2, Math.ceil(canvas.height / size) + 2];
        this.light = sized(this.light, width, height);
        const light = this.light.getContext("2d");
        if (!light) return null;

        light.fillStyle = tintColour(this.sky);
        light.fillRect(0, 0, width, height);
        if (this.sky.lights > 0) {
            this.lights ??= new NightLights(this.density, this.builds, this.tones);
            // Over the tint, not added to it: that would bring back daylight
            this.lights.draw(light, { left, top, step }, this.sky.lights);
        }
        if (!this.tones || !this.lights || this.sky.lights === 0) return { light: this.light, fit };

        this.glow = sized(this.glow, width, height);
        const glow = this.glow.getContext("2d");
        glow?.clearRect(0, 0, width, height);
        if (glow) this.lights.draw(glow, { left, top, step }, this.sky.lights);
        return { light: this.light, glow: this.glow, fit };
    }
}
