import type { FrameState } from "ol/Map";

import {
    FRONT_FROM,
    FRONT_SCALE,
    NOISE_REPEAT,
    NOISE_SIDE,
} from "@/components/features/map/core/atmosphere-shader.ts";
import type { BorderLook } from "@/components/features/map/config/border-looks.ts";
import { amountName, lapsName } from "@/components/features/map/core/effects/index.ts";
import { LapCounter, type Sight } from "@/components/features/map/core/laps.ts";
import { SkyPainter, cloudShape } from "@/components/features/map/core/sky-painter.ts";
import { effectOf, seenFrom, strengthAt, type EffectId } from "@/components/features/map/lib/effects.ts";
import { Gusts, MOST_GUSTS } from "@/components/features/map/lib/gusts.ts";
import {
    STRIKE_SECONDS,
    cloudOpacity,
    mixLooks,
    nextStrikeIn,
    shadowOpacity,
    strikeLight,
    windSpeed,
    type WeatherLook,
} from "@/components/features/map/lib/weather.ts";
import { Sharpness } from "@/components/features/map/lib/sharpness.ts";

/** Clouds are slow, so they need fewer frames than rain. Fast screens don't get more either. */
const FRAME_MS = { calm: 1000 / 30, busy: 1000 / 60 };
/** A longer break, like in a background tab, isn't caught up on. */
const LONGEST_STEP = 0.1;
/** The map still moves if it did this many milliseconds ago. */
const MOVING_MS = 50;
/** Less than this of a cloud or of the weather can't be seen. */
const UNSEEN = 0.003;
/** How fast one weather flows into the next, and the border moves: the time for about two thirds of it, in seconds. */
const WEATHER_SECONDS = 0.9;
const BORDER_SECONDS = 0.6;
/** Without a mouse to blow clouds away, they lift while a finger moves the map, and come back once it rests. */
const LIFT = { most: 0.8, up: 0.2, down: 0.9, restMs: 900 };
/** The border never thickens over more than this part of a small world. */
const DEEPEST = 0.15;
/** Clouds are nearer than the ground, so they move a little more with the map. */
const PARALLAX = 0.12;
/** The ground glows this long after a strike. */
const EMBER_SECONDS = 2.7;
const FADE_SECONDS = { out: 0.2, in: 0.8 };
/** The time for about two thirds of an effect to come or go. */
const EFFECT_SECONDS = 0.8;
/** The colour around lightning. */
const BOLT = { plain: [0.48, 0.42, 1], charged: [0.05, 0.75, 1] };

/** What the sky shows. */
export interface Scene {
    /** What the border is made of. */
    material: BorderLook;
    /** Blocks from spawn to the border. While it isn't known, there is no sky. */
    radius: number | undefined;
    look: WeatherLook;
    thunder: boolean;
    /** In a fixed order, so the same ones always make the same picture. */
    effects: readonly EffectId[];
}

/** What the sky needs to know about the light. */
export interface SkyLight {
    /** The colour of the light at this time of day, each part 0 to 255. */
    tint: readonly number[];
    /** In ticks. */
    time: number;
    /** How brightly each cell of the towns is lit, once that's known. */
    towns: Float32Array | null;
    /** The same for one spot. */
    townAt: Sight["townAt"];
}

/** The fronts start over last, so the clouds do too then. */
const WIND_REPEAT = NOISE_REPEAT * FRONT_SCALE;
const wrap = (value: number) => ((value % WIND_REPEAT) + WIND_REPEAT) % WIND_REPEAT;
/** Lightning comes from the thick part of a front. */
const STRIKES_FROM = FRONT_FROM + 0.08;

/** The shape of the storm fronts over a spot, 0 to 1, as the shader sees it. */
function frontAt(x: number, z: number, wind: number[]) {
    const cell = (NOISE_REPEAT / NOISE_SIDE) * FRONT_SCALE;
    const [column, row] = [wrap(x + wind[0]), wrap(z + wind[1])].map((at) => Math.floor(at / cell) % NOISE_SIDE);
    return cloudShape[row * NOISE_SIDE + column] / 255;
}
const unit = (colour: readonly number[]) => colour.map((part) => part / 255);

/**
 * The sky over the map: clouds and their shadows, rain, lightning, and what hides the world's edge. It moves by
 * itself, without the map having to draw its pins and tiles again.
 */
export class Atmosphere {
    readonly canvas = document.createElement("canvas");
    private readonly climate = new Image();
    private painter: SkyPainter | null;
    private frame = 0;
    private lastDrawn = 0;
    private lastFrame = 0;
    /** When the sky was last drawn along with the map. */
    private movedAt = -Infinity;
    /** The screen, in px. The canvas has fewer on a slow machine. */
    private size = [0, 0];
    private readonly sharpness = new Sharpness();
    /** Nothing is drawn, and nothing has to be. */
    private isBlank = false;
    private view: { center: number[]; resolution: number } | null = null;

    private scene: Scene;
    private next: Scene | null = null;
    private look: WeatherLook;
    private fade = 0;

    private time = 0;
    private wind = [0, 0];
    private change = 0;
    private pan = [0, 0];
    /** The border right now, while it moves to its new place. */
    private radius: number | undefined;
    /** How much of each effect there is, on its way in or out. */
    private readonly amounts = new Map<EffectId, number>();
    private readonly laps = new LapCounter();
    private readonly gusts = new Gusts();
    private touch = { isDown: false, movedAt: -Infinity, lift: 0 };
    private strike = { x: 0, z: 0, seed: 0, at: -Infinity, next: nextStrikeIn(0.2) };

    constructor(scene: Scene, private readonly still: boolean, private readonly light: SkyLight) {
        this.scene = scene;
        this.look = scene.look;
        this.radius = scene.radius;
        // Its own class name, or OpenLayers would draw the pins on this canvas
        this.canvas.className = "map-atmosphere";
        this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
        this.climate.src = "/map/climate.png";
        this.painter = SkyPainter.on(this.canvas, this.climate);
        if (still) this.showEffectsAtOnce();
        this.canvas.addEventListener("webglcontextlost", this.handleLost);
        this.canvas.addEventListener("webglcontextrestored", this.handleRestored);
        if (still) this.fade = 1;
        else this.frame = requestAnimationFrame(this.step);
    }

    show(scene: Scene) {
        const current = this.next ?? this.scene;
        if (scene.material === current.material) {
            if (this.next) this.next = scene;
            else this.scene = scene;
        } else {
            this.next = scene;
        }
        if (!this.still) return;
        [this.scene, this.next, this.look, this.radius] = [scene, null, scene.look, scene.radius];
        this.showEffectsAtOnce();
        this.draw();
    }

    /** Without motion, an effect is there or not, and only those that never move. */
    private showEffectsAtOnce() {
        this.amounts.clear();
        for (const id of this.scene.effects) if (effectOf(id).standsStill) this.amounts.set(id, 1);
    }

    /** Where the mouse or finger is on the map, in px. */
    pointAt([x, y]: number[], isTouch: boolean) {
        this.touch.isDown = isTouch;
        this.gusts.follow(x, y, isTouch);
        this.blowAtOnce();
    }

    /** The mouse left the map, or the finger let go. */
    stopPointing() {
        this.touch.isDown = false;
        this.gusts.release();
        this.blowAtOnce();
    }

    /** Draws along with the map, so the sky never lags behind the ground. */
    render(frameState: FrameState) {
        const { center, resolution } = frameState.viewState;
        // The view counts north upwards, Minecraft counts it down
        const spot = [center[0], -center[1]];
        const { view } = this;
        const isSame = view && view.resolution === resolution && spot.every((value, i) => value === view.center[i]);
        if (this.view) {
            const moved = spot.map((value, i) => value - this.view!.center[i]);
            this.pan = this.pan.map((value, i) => value - moved[i] / resolution);
            this.wind = this.wind.map((value, i) => wrap(value + moved[i] * PARALLAX));
            // Also while the map still glides on after a swipe
            const isMoved = moved.some((value) => Math.abs(value) > resolution / 2) || resolution !== this.view.resolution;
            if (isMoved && (this.touch.isDown || this.touch.lift > 0.1)) this.touch.movedAt = performance.now();
        }
        this.view = { center: spot, resolution };

        // The blocks are large, so sharper screens don't need more pixels
        this.size = frameState.size;
        const isResized = this.fitCanvas();
        // Players walk on their own, and the sky moves on its own. Without motion, it only changes with the light
        if (isSame && !isResized && !this.still) return this.canvas;
        this.movedAt = performance.now();
        this.draw();
        return this.canvas;
    }

    private fitCanvas() {
        const [width, height] = this.size.map((side) => Math.ceil(side * this.sharpness.share));
        if (this.canvas.width === width && this.canvas.height === height) return false;
        [this.canvas.width, this.canvas.height] = [width, height];
        this.isBlank = false;
        return true;
    }

    dispose() {
        cancelAnimationFrame(this.frame);
        this.canvas.removeEventListener("webglcontextlost", this.handleLost);
        this.canvas.removeEventListener("webglcontextrestored", this.handleRestored);
        this.canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
    }

    private readonly handleLost = (event: Event) => {
        event.preventDefault();
        this.painter = null;
    };

    private readonly handleRestored = () => {
        this.painter = SkyPainter.on(this.canvas, this.climate);
        this.isBlank = false;
        this.draw();
    };

    private readonly step = (now: number) => {
        this.frame = requestAnimationFrame(this.step);
        // While nothing is drawn, the sky isn't what makes it slow
        if (!this.isBlank) this.sharpness.add(now - this.lastFrame);
        this.lastFrame = now;
        const isCalm = this.sharpness.isReduced || (this.look.rain < 0.01 && this.fade === 1 && !this.seenEffects().some((id) => effectOf(id).isFast));
        // A little less, because frames never come exactly on time
        if (now - this.lastDrawn < (isCalm ? FRAME_MS.calm : FRAME_MS.busy) - 4) return;
        const seconds = Math.min(LONGEST_STEP, (now - this.lastDrawn) / 1000);
        this.lastDrawn = now;
        if (!this.view) return;
        this.advance(seconds, this.view.resolution);
        const isResized = this.fitCanvas();
        // While the map moves, it's drawn along with it. Twice in one frame would be for nothing
        if (isResized || now - this.movedAt > MOVING_MS) this.draw();
    };

    private advance(seconds: number, resolution: number) {
        const drift = (this.scene.material.drift ?? windSpeed(resolution)) * seconds;
        // Clouds in Minecraft always move west. Adding to the wind moves them that way
        this.wind = [wrap(this.wind[0] + drift), this.wind[1]];
        this.change = wrap(this.change + drift * 0.1);
        // Starts over before the numbers get too large for smooth rain
        this.time = (this.time + seconds) % 600;

        const { next } = this;
        if (next) {
            this.fade = Math.max(0, this.fade - seconds / FADE_SECONDS.out);
            if (this.fade === 0) [this.scene, this.look, this.radius, this.next] = [next, next.look, next.radius, null];
        } else if (this.scene.radius !== undefined) {
            this.fade = Math.min(1, this.fade + seconds / FADE_SECONDS.in);
        }
        this.look = mixLooks(this.look, this.scene.look, 1 - Math.exp(-seconds / WEATHER_SECONDS));
        if (this.scene.radius !== undefined) {
            this.radius ??= this.scene.radius;
            this.radius += (this.scene.radius - this.radius) * (1 - Math.exp(-seconds / BORDER_SECONDS));
        }
        this.gusts.advance(seconds, resolution, this.groundAt);
        const { touch } = this;
        const lifts = performance.now() - touch.movedAt < LIFT.restMs;
        touch.lift += ((lifts ? 1 : 0) - touch.lift) * (1 - Math.exp(-seconds / (lifts ? LIFT.up : LIFT.down)));
        this.advanceStrike(seconds);
        this.advanceEffects(seconds);
    }

    private advanceEffects(seconds: number) {
        const effects: readonly EffectId[] = this.next ? [] : this.scene.effects;
        for (const id of new Set<EffectId>([...effects, ...this.amounts.keys()])) {
            const amount = this.amounts.get(id) ?? 0;
            const target = effects.includes(id) ? 1 : 0;
            const next = target + (amount - target) * Math.exp(-seconds / EFFECT_SECONDS);
            if (target === 0 && next < 0.02) this.amounts.delete(id);
            else this.amounts.set(id, next);
        }
        const { view, size } = this;
        if (!view || this.amounts.size === 0) return;
        const reach = size.map((side) => (side / 2) * view.resolution);
        this.laps.advance(this.seenEffects(), seconds, { center: view.center, reach, townAt: this.light.townAt });
    }

    /** The effects that can be seen from here, in a fixed order. */
    private seenEffects() {
        const { resolution } = this.view ?? { resolution: 1 };
        return [...this.amounts.keys()].filter((id) => seenFrom(id, resolution) > 0).sort();
    }

    private readonly groundAt = (x: number, y: number) => {
        const { center, resolution } = this.view ?? { center: [0, 0], resolution: 1 };
        return [center[0] + (x - this.size[0] / 2) * resolution, center[1] + (y - this.size[1] / 2) * resolution];
    };

    /** Without motion, clouds are there or not. */
    private blowAtOnce() {
        if (!this.still || !this.view) return;
        this.gusts.advance(60, this.view.resolution, this.groundAt);
        this.draw();
    }

    private advanceStrike(seconds: number) {
        const { strike, view, size } = this;
        // Its age while it can be seen
        strike.at += seconds;
        if (!this.scene.thunder || !view || this.radius === undefined) return;
        strike.next -= seconds;
        if (strike.next > 0) return;
        strike.next = nextStrikeIn(Math.random());
        const spots = Array.from({ length: 16 }, () => {
            const x = view.center[0] + (Math.random() - 0.5) * 0.8 * size[0] * view.resolution;
            const z = view.center[1] + (Math.random() - 0.3) * 0.7 * size[1] * view.resolution;
            return { x, z, front: frontAt(x, z, this.wind) };
        });
        // Not always the thickest spot, or it would strike there again and again
        const best = spots.find(({ front }) => front > STRIKES_FROM);
        if (!best) {
            strike.next = 1;
            return;
        }
        const { x, z } = best;
        // Only where it can be seen, not in the clouds around the world
        if (Math.hypot(x, z) > this.radius - this.scene.material.depth) {
            strike.next = 0.1;
            return;
        }
        Object.assign(strike, { x, z, seed: Math.random(), at: 0 });
    }

    /** Zoomed in under a clear sky, there's nothing over the land, and often the border is far away too. */
    private hasNothingToShow() {
        const { view, look, strike, radius } = this;
        if (!view) return true;
        // The border has large blocks, so they start a little before it does
        const farthest = Math.hypot(...view.center) + (Math.hypot(...this.size) / 2 + 40) * view.resolution + 64;
        const seesBorder = radius === undefined || farthest > radius - this.borderDepth;
        const seesClouds = look.cover > UNSEEN && cloudOpacity(view.resolution) > UNSEEN;
        const seesWeather = Math.max(look.rain, look.gloom) > UNSEEN || strike.at < EMBER_SECONDS;
        return !seesBorder && !seesClouds && !seesWeather && this.seenEffects().length === 0;
    }

    private get borderDepth() {
        return Math.min(this.scene.material.depth, (this.radius ?? 0) * DEEPEST);
    }

    private draw() {
        const { painter, view, scene, look, strike, radius } = this;
        if (!painter || !view) return;
        // The first time it's still drawn, to wipe away what was there
        const wasBlank = this.isBlank;
        this.isBlank = this.hasNothingToShow();
        if (wasBlank && this.isBlank) return;
        const { material } = scene;
        const { resolution } = view;
        const gusts = this.gusts.list().flatMap(({ x, z, reach, strength }) => [x, z, reach, strength]);
        const effects = this.seenEffects();
        if (effects.some((id) => effectOf(id).needsTowns)) painter.setTowns(this.light.towns);
        painter.paint(effects, {
            ...Object.fromEntries(effects.map((id) => [amountName(id), (this.amounts.get(id) ?? 0) * seenFrom(id, resolution) * strengthAt(id, this.light.time)])),
            ...Object.fromEntries(effects.filter((id) => effectOf(id).laps).map((id) => [lapsName(id), this.laps.of(id)])),
            uSize: this.size,
            uSharpness: this.sharpness.share,
            uCenter: view.center,
            uResolution: resolution,
            uWind: this.wind,
            uChange: [this.change, 0],
            uPan: this.pan,
            uTime: this.time,
            uFade: radius === undefined ? 0 : this.fade,
            uCover: look.cover,
            uGloom: look.gloom,
            uGrey: look.grey,
            // Rain that doesn't move is only noise
            uRain: this.still ? 0 : look.rain,
            uStorm: look.storm,
            uCloud: cloudOpacity(resolution),
            uShadow: shadowOpacity(resolution),
            uTint: material.drift === undefined ? unit(this.light.tint) : [1, 1, 1],
            uGusts: [...gusts, ...Array<number>(MOST_GUSTS * 4 - gusts.length).fill(0)],
            uGone: this.touch.lift * LIFT.most,
            uRadius: radius ?? 0,
            uDepth: this.borderDepth,
            uLit: unit(material.lit),
            uShade: unit(material.shade),
            uFar: unit(material.far),
            uSpark: material.spark ? [...unit(material.spark), 1] : [0, 0, 0, 0],
            uStrike: [strike.x, strike.z],
            uStrikeLight: strike.at < STRIKE_SECONDS ? strikeLight(strike.at) : 0,
            // Endless until the first strike, and the shader can't take that
            uStrikeAge: Math.abs(strike.at) < 99 ? strike.at : 99,
            uStrikeSeed: strike.seed,
            uStrikeColour: effects.includes("chargedStorm") ? BOLT.charged : BOLT.plain,
        });
    }
}
