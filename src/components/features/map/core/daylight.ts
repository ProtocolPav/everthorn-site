import type RenderEvent from "ol/render/Event";

import { NightLights } from "@/components/features/map/core/night-lights.ts";
import { isPlainDay, skyAt, ticksBetween, timeOf, tintColour, type Sky } from "@/components/features/map/lib/daylight.ts";
import type { Density } from "@/components/features/map/lib/light-map.ts";

/** The sky follows the picked time with this delay, so a jump becomes a short sunrise or sunset. */
const GLIDE_SECONDS = 0.22;
/** Closer than this many ticks is there. */
const ARRIVED = 4;
/** The light is soft, so a smaller picture of it, scaled up, looks the same and is much lighter to draw. */
const SHRINK = 2;

/** The map's own background (`bg-gray-950`), for places without ground. */
const VOID = "#030712";

/** A part of the canvas, in device px: left, top, width, height. */
type Box = readonly [number, number, number, number];

function sized(canvas = document.createElement("canvas"), width: number, height: number) {
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
    return canvas;
}

/**
 * The time of day over a map's ground: a tint, and lamps in the towns. It never touches pins, names or borders.
 *
 * Times are in ticks, like in the game. It takes any time at any moment and flows there the short way round.
 */
export class Daylight {
    /** Draws the map again. */
    redraw?: () => void;
    /** The time that was picked. */
    private target: number;
    /** The time that can be seen, on its way there. */
    private seen: number;
    private sky: Sky;
    private readonly listeners = new Set<() => void>();
    private builds: number[][] = [];
    private density: Density | null = null;
    /** Made when it first gets dark. */
    private lights: NightLights | null = null;
    private frame = 0;
    private lastStep = 0;
    /** Only the lamps themselves. */
    private lamps?: HTMLCanvasElement;
    /** What the ground is multiplied by: the tint with the light of the lamps in it. */
    private light?: HTMLCanvasElement;

    constructor(time: number) {
        this.target = this.seen = timeOf(time);
        this.sky = skyAt(time);
    }

    /** The colour of the light right now, also while it changes. */
    get tint() {
        return this.sky.tint;
    }

    /** These two work with React's `useSyncExternalStore`. */
    readonly getTime = () => this.target;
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
        this.redraw?.();
    }

    /** How densely the world is built. Until this is known, only the pins have a lamp. */
    setDensity(density: Density) {
        this.density = density;
        this.lights = null;
        this.redraw?.();
    }

    setTime(time: number) {
        if (timeOf(time) === this.target) return;
        this.target = timeOf(time);
        this.listeners.forEach((listener) => listener());
        if (this.frame) return;
        this.lastStep = performance.now();
        this.frame = requestAnimationFrame(this.step);
    }

    private readonly step = (now: number) => {
        const seconds = Math.min(0.1, Math.max(0, now - this.lastStep) / 1000);
        this.lastStep = now;
        const left = ticksBetween(this.seen, this.target);
        const isThere = Math.abs(left) < ARRIVED;
        this.seen = isThere ? this.target : timeOf(this.seen + left * (1 - Math.exp(-seconds / GLIDE_SECONDS)));
        this.sky = skyAt(this.seen);
        this.redraw?.();
        this.frame = isThere ? 0 : requestAnimationFrame(this.step);
    };

    /** Puts the light over the ground that has just been drawn: all of it, or only these parts. */
    shade(event: RenderEvent, parts?: Box[]) {
        const context = event.context as CanvasRenderingContext2D;
        const { canvas } = context;
        const light = this.drawLight(event);
        if (!light) return;
        context.save();
        context.globalAlpha = 1;
        if (!parts) {
            // Multiplying with nothing would leave the bare tint there
            context.globalCompositeOperation = "destination-over";
            context.fillStyle = VOID;
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.globalCompositeOperation = "multiply";
        context.imageSmoothingEnabled = true;
        const cover = (picture: HTMLCanvasElement) => {
            for (const [left, top, width, height] of parts ?? [[0, 0, canvas.width, canvas.height]]) {
                context.drawImage(picture, left / SHRINK, top / SHRINK, width / SHRINK, height / SHRINK, left, top, width, height);
            }
        };
        cover(light);
        if (this.lamps && this.sky.lights > 0) {
            context.globalCompositeOperation = "lighter";
            context.globalAlpha = 0.8;
            cover(this.lamps);
        }
        context.restore();
    }

    private drawLight({ context: target, frameState }: RenderEvent): HTMLCanvasElement | null {
        if (!frameState || isPlainDay(this.sky)) return null;
        const { canvas } = target as CanvasRenderingContext2D;
        const [width, height] = [Math.ceil(canvas.width / SHRINK), Math.ceil(canvas.height / SHRINK)];
        this.lamps = sized(this.lamps, width, height);
        this.light = sized(this.light, width, height);
        const lamps = this.lamps.getContext("2d");
        const light = this.light.getContext("2d");
        if (!lamps || !light) return null;

        lamps.clearRect(0, 0, width, height);
        light.fillStyle = tintColour(this.sky);
        light.fillRect(0, 0, width, height);
        if (this.sky.lights > 0) {
            this.lights ??= new NightLights(this.density, this.builds);
            const { center, resolution } = frameState.viewState;
            const view = {
                left: center[0] - (frameState.size[0] / 2) * resolution,
                // The view counts north upwards, Minecraft counts it down
                top: -center[1] - (frameState.size[1] / 2) * resolution,
                scale: frameState.pixelRatio / SHRINK / resolution,
            };
            // Over the tint, not added to it: that would bring back daylight
            this.lights.draw(light, lamps, view, this.sky.lights);
        }
        return this.light;
    }
}
