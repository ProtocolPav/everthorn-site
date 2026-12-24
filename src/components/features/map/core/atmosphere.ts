import type { FrameState } from "ol/Map";

import {
    FRAGMENT_SHADER,
    FRONT_FROM,
    FRONT_SCALE,
    NOISE_REPEAT,
    NOISE_SIDE,
    VERTEX_SHADER,
} from "@/components/features/map/core/atmosphere-shader.ts";
import type { BorderLook } from "@/components/features/map/config/border-looks.ts";
import { cloudNoise } from "@/components/features/map/lib/cloud-noise.ts";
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
import type { Daylight } from "@/components/features/map/core/daylight.ts";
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

/** What the sky shows. */
export interface Scene {
    /** What the border is made of. */
    material: BorderLook;
    /** Blocks from spawn to the border. While it isn't known, there is no sky. */
    radius: number | undefined;
    look: WeatherLook;
    thunder: boolean;
    showsStars: boolean;
}

type Values = Record<string, number | readonly number[]>;

/** The fronts start over last, so the clouds do too then. */
const WIND_REPEAT = NOISE_REPEAT * FRONT_SCALE;
const wrap = (value: number) => ((value % WIND_REPEAT) + WIND_REPEAT) % WIND_REPEAT;
/** Lightning comes from the thick part of a front. */
const STRIKES_FROM = FRONT_FROM + 0.08;
const cloudShape = cloudNoise(NOISE_SIDE, 1);

/** The shape of the storm fronts over a spot, 0 to 1, as the shader sees it. */
function frontAt(x: number, z: number, wind: number[]) {
    const cell = (NOISE_REPEAT / NOISE_SIDE) * FRONT_SCALE;
    const [column, row] = [wrap(x + wind[0]), wrap(z + wind[1])].map((at) => Math.floor(at / cell) % NOISE_SIDE);
    return cloudShape[row * NOISE_SIDE + column] / 255;
}
const unit = (colour: readonly number[]) => colour.map((part) => part / 255);

function compile(gl: WebGLRenderingContext, type: number, code: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return shader;
}

/** Sets up the drawing. Returns what draws one picture, or null when this browser can't. */
function createPainter(canvas: HTMLCanvasElement, climate: HTMLImageElement): ((values: Values) => void) | null {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return null;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (!gl.isContextLost()) console.error("Failed to set up the map's sky:", gl.getProgramInfoLog(program));
        return null;
    }
    gl.useProgram(program);

    // One triangle that's larger than the screen
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    const [shape, change] = [cloudShape, cloudNoise(NOISE_SIDE, 2)];
    const pixels = new Uint8Array(NOISE_SIDE * NOISE_SIDE * 4);
    shape.forEach((value, i) => {
        pixels[i * 4] = value;
        pixels[i * 4 + 1] = change[i];
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE_SIDE, NOISE_SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Until it has loaded, it rains everywhere
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, "uClimate"), 1);
    climate
        .decode()
        .then(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, climate))
        .catch((error) => console.error("Failed to load the map's climate:", error));

    const places = new Map<string, WebGLUniformLocation | null>();
    return (values) => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        for (const [name, value] of Object.entries(values)) {
            if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
            const place = places.get(name)!;
            if (typeof value === "number") gl.uniform1f(place, value);
            else if (value.length === 2) gl.uniform2fv(place, value);
            else if (value.length === 3) gl.uniform3fv(place, value);
            else gl.uniform4fv(place, value);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
}

/**
 * The sky over the map: clouds and their shadows, rain, lightning, and what hides the world's edge. It moves by
 * itself, without the map having to draw its pins and tiles again.
 */
export class Atmosphere {
    readonly canvas = document.createElement("canvas");
    private readonly climate = new Image();
    private paint: ((values: Values) => void) | null;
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
    private readonly gusts = new Gusts();
    private touch = { isDown: false, movedAt: -Infinity, lift: 0 };
    private strike = { x: 0, z: 0, seed: 0, at: -Infinity, next: nextStrikeIn(0.2) };

    /** `light` is the light at this time of day. */
    constructor(scene: Scene, private readonly still: boolean, private readonly light: () => Daylight["now"]) {
        this.scene = scene;
        this.look = scene.look;
        this.radius = scene.radius;
        // Its own class name, or OpenLayers would draw the pins on this canvas
        this.canvas.className = "map-atmosphere";
        this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
        this.climate.src = "/map/climate.png";
        this.paint = createPainter(this.canvas, this.climate);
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
        this.draw();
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
        this.paint = null;
    };

    private readonly handleRestored = () => {
        this.paint = createPainter(this.canvas, this.climate);
        this.isBlank = false;
        this.draw();
    };

    private readonly step = (now: number) => {
        this.frame = requestAnimationFrame(this.step);
        // While nothing is drawn, the sky isn't what makes it slow
        if (!this.isBlank) this.sharpness.add(now - this.lastFrame);
        this.lastFrame = now;
        const isCalm = this.sharpness.isReduced || (this.look.rain < 0.01 && this.fade === 1);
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
        return !seesBorder && !seesClouds && !seesWeather;
    }

    private get borderDepth() {
        return Math.min(this.scene.material.depth, (this.radius ?? 0) * DEEPEST);
    }

    private draw() {
        const { paint, view, scene, look, strike, radius } = this;
        if (!paint || !view) return;
        // The first time it's still drawn, to wipe away what was there
        const wasBlank = this.isBlank;
        this.isBlank = this.hasNothingToShow();
        if (wasBlank && this.isBlank) return;
        const { material } = scene;
        const { resolution } = view;
        const light = this.light();
        const gusts = this.gusts.list().flatMap(({ x, z, reach, strength }) => [x, z, reach, strength]);
        paint({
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
            uStars: material.hasStars && scene.showsStars ? Math.min(1, Math.max(0, light.lights - 0.5) * 2) : 0,
            uCloud: cloudOpacity(resolution),
            uShadow: shadowOpacity(resolution),
            uTint: material.drift === undefined ? unit(light.tint) : [1, 1, 1],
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
        });
    }
}
