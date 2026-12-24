import { NOISE_SIDE, VERTEX_SHADER, fragmentShader } from "@/components/features/map/core/atmosphere-shader.ts";
import { cloudNoise } from "@/components/features/map/lib/cloud-noise.ts";
import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { CELLS } from "@/components/features/map/lib/light-map.ts";
import { drawSheet } from "@/components/features/map/lib/sprites.ts";

export type Values = Record<string, number | readonly number[]>;

/** The clouds' shapes, also for finding out where a storm front is. */
export const cloudShape = cloudNoise(NOISE_SIDE, 1);

/** Which picture the shader finds where. */
const PICTURES = { uNoise: 0, uClimate: 1, uTowns: 2, uSprites: 3 };

interface Program {
    program: WebGLProgram;
    places: Map<string, WebGLUniformLocation | null>;
    /** Whether it could be made. Null while the graphics card is still at it. */
    isReady: boolean | null;
}

/** Draws the sky. Every set of effects has a program of its own, so nothing is worked out that isn't there. */
export class SkyPainter {
    private readonly programs = new Map<string, Program>();
    private readonly parallel: { COMPLETION_STATUS_KHR: number } | null;
    private used: Program | null = null;
    private towns: Float32Array | null = null;
    private hasSprites = false;

    private constructor(private readonly gl: WebGLRenderingContext, climate: HTMLImageElement) {
        this.parallel = gl.getExtension("KHR_parallel_shader_compile");
        // One triangle that's larger than the screen
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const change = cloudNoise(NOISE_SIDE, 2);
        const pixels = new Uint8Array(NOISE_SIDE * NOISE_SIDE * 4);
        cloudShape.forEach((value, i) => {
            pixels[i * 4] = value;
            pixels[i * 4 + 1] = change[i];
        });
        this.addPicture("uNoise", gl.LINEAR, gl.REPEAT);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE_SIDE, NOISE_SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

        // Until it has loaded, it rains everywhere
        this.addPicture("uClimate", gl.LINEAR, gl.CLAMP_TO_EDGE);
        climate
            .decode()
            .then(() => {
                gl.activeTexture(gl.TEXTURE0 + PICTURES.uClimate);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, climate);
            })
            .catch((error) => console.error("Failed to load the map's climate:", error));
        this.addPicture("uTowns", gl.LINEAR, gl.CLAMP_TO_EDGE);
        this.addPicture("uSprites", gl.NEAREST, gl.CLAMP_TO_EDGE);
    }

    /** Null when this browser can't draw it. */
    static on(canvas: HTMLCanvasElement, climate: HTMLImageElement) {
        const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
        if (!gl) return null;
        const painter = new SkyPainter(gl, climate);
        // The first one can't wait
        painter.used = painter.programFor([]);
        return painter.finish(painter.used, true) ? painter : null;
    }

    private addPicture(name: keyof typeof PICTURES, filter: number, wrap: number) {
        const { gl } = this;
        gl.activeTexture(gl.TEXTURE0 + PICTURES[name]);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    }

    private programFor(effects: readonly EffectId[]) {
        const key = effects.join();
        const known = this.programs.get(key);
        if (known) return known;
        const { gl } = this;
        const program = gl.createProgram();
        const codes = [
            [gl.VERTEX_SHADER, VERTEX_SHADER],
            [gl.FRAGMENT_SHADER, fragmentShader(effects)],
        ] as const;
        for (const [type, code] of codes) {
            const shader = gl.createShader(type)!;
            gl.shaderSource(shader, code);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.bindAttribLocation(program, 0, "corner");
        gl.linkProgram(program);
        const made: Program = { program, places: new Map(), isReady: null };
        this.programs.set(key, made);
        return made;
    }

    /** Whether a program can be used now. Asking too early would stop everything until it's done. */
    private finish(made: Program, waits = false) {
        const { gl, parallel } = this;
        if (made.isReady !== null) return made.isReady;
        if (!waits && parallel && !gl.getProgramParameter(made.program, parallel.COMPLETION_STATUS_KHR)) return false;
        made.isReady = gl.getProgramParameter(made.program, gl.LINK_STATUS) as boolean;
        if (!made.isReady) {
            if (!gl.isContextLost()) {
                const shaders = gl.getAttachedShaders(made.program) ?? [];
                console.error("Failed to set up the map's sky:", gl.getProgramInfoLog(made.program), ...shaders.map((shader) => gl.getShaderInfoLog(shader)));
            }
            return false;
        }
        gl.useProgram(made.program);
        for (const [name, unit] of Object.entries(PICTURES)) gl.uniform1i(gl.getUniformLocation(made.program, name), unit);
        return true;
    }

    /** Where towns are lit, 0 to 1 for each cell. */
    setTowns(light: Float32Array | null) {
        if (!light || light === this.towns) return;
        this.towns = light;
        const { gl } = this;
        gl.activeTexture(gl.TEXTURE0 + PICTURES.uTowns);
        const pixels = Uint8Array.from(light, (value) => value * 255);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, CELLS, CELLS, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, pixels);
    }

    paint(effects: readonly EffectId[], values: Values) {
        const { gl } = this;
        if (effects.length > 0 && !this.hasSprites) {
            this.hasSprites = true;
            const { width, height, pixels } = drawSheet();
            gl.activeTexture(gl.TEXTURE0 + PICTURES.uSprites);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        }
        // While a new one is being made, the one before goes on
        const wanted = this.programFor(effects);
        if (this.finish(wanted)) this.used = wanted;
        if (!this.used) return;
        const { program, places } = this.used;
        gl.useProgram(program);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        for (const [name, value] of Object.entries(values)) {
            if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
            const place = places.get(name)!;
            if (typeof value === "number") gl.uniform1f(place, value);
            else if (value.length === 2) gl.uniform2fv(place, value);
            else if (value.length === 3) gl.uniform3fv(place, value);
            else gl.uniform4fv(place, value);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
}
