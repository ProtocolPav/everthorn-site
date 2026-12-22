import { ATLAS_COLUMNS, TILE_NAMES, TILE_SIZE } from "@/components/features/landing-page/config/town-tiles.ts";
import { TOWN_CENTRE } from "@/components/features/landing-page/config/town-spots.ts";
import type { Daylight } from "@/components/features/landing-page/config/town-sky.ts";
import { VERTEX_BYTES, type MeshData } from "@/components/features/landing-page/lib/town-mesh.ts";
import { lookAxes, multiply, normalize, orthographic, viewMatrix, type Mat4, type Vec3 } from "@/components/features/landing-page/lib/town-math.ts";
import { BLOCK_FRAGMENT, BLOCK_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "@/components/features/landing-page/lib/town-shaders.ts";

type Uniforms = Record<string, WebGLUniformLocation | null>;

interface GpuMesh {
    vao: WebGLVertexArrayObject;
    buffer: WebGLBuffer;
    quads: number;
}

/** When a mesh's blocks appear: `clock` passes each block's birth, and it takes `span` to settle from `drop` blocks up. */
export interface MeshTiming {
    clock: number;
    span: number;
    drop: number;
}

export interface Frame {
    camera: Mat4;
    daylight: Daylight;
    time: number;
    town: MeshTiming;
    house: MeshTiming;
    placed: MeshTiming;
}

const ATTRIBUTES: [size: number, type: "FLOAT" | "UNSIGNED_BYTE" | "BYTE", normalized: boolean, offset: number][] = [
    [3, "FLOAT", false, 0],
    [4, "UNSIGNED_BYTE", false, 12],
    [4, "UNSIGNED_BYTE", false, 16],
    [4, "BYTE", true, 20],
    [4, "UNSIGNED_BYTE", true, 24],
    [1, "FLOAT", false, 28],
];
const SETTLED: MeshTiming = { clock: 1e6, span: 1, drop: 0 };

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): { program: WebGLProgram; uniforms: Uniforms } {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed to compile");
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const uniforms: Uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
    for (let i = 0; i < count; i++) {
        const { name } = gl.getActiveUniform(program, i)!;
        uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
}

/** The tiles as a texture array, one layer each, so neighbouring tiles never bleed into each other. */
function uploadTiles(gl: WebGL2RenderingContext, atlas: HTMLImageElement): WebGLTexture {
    const canvas = document.createElement("canvas");
    canvas.width = atlas.naturalWidth;
    canvas.height = atlas.naturalHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(atlas, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.SRGB8_ALPHA8, TILE_SIZE, TILE_SIZE, TILE_NAMES.length);
    TILE_NAMES.forEach((_, layer) => {
        const tile = context.getImageData((layer % ATLAS_COLUMNS) * TILE_SIZE, Math.floor(layer / ATLAS_COLUMNS) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, TILE_SIZE, TILE_SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, tile.data);
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    return texture;
}

export class TownRenderer {
    private readonly gl: WebGL2RenderingContext;
    private readonly blocks: ReturnType<typeof link>;
    private readonly shadows: ReturnType<typeof link>;
    private readonly indices: WebGLBuffer;
    private readonly tiles: WebGLTexture;
    private readonly shadowMap: WebGLTexture;
    private readonly shadowFrame: WebGLFramebuffer;
    private readonly shadowSize: number;
    private readonly town: GpuMesh;
    private readonly water: GpuMesh;
    private readonly house: GpuMesh;
    private readonly placed: GpuMesh;
    private readonly actors: GpuMesh;
    private readonly clouds: GpuMesh;

    constructor(canvas: HTMLCanvasElement, atlas: HTMLImageElement, meshes: { town: MeshData; water: MeshData; house: MeshData }, shadowSize: number) {
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
        if (!gl) throw new Error("WebGL2 is not available");
        this.gl = gl;
        this.shadowSize = shadowSize;
        this.blocks = link(gl, BLOCK_VERTEX, BLOCK_FRAGMENT);
        this.shadows = link(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
        this.tiles = uploadTiles(gl, atlas);

        const most = Math.max(meshes.town.quads, 8192);
        const indices = new Uint32Array(most * 6);
        for (let q = 0; q < most; q++) indices.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
        this.indices = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

        this.town = this.createMesh(meshes.town);
        this.water = this.createMesh(meshes.water);
        this.house = this.createMesh(meshes.house);
        this.placed = this.createMesh();
        this.actors = this.createMesh();
        this.clouds = this.createMesh();

        this.shadowMap = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.shadowMap);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, shadowSize, shadowSize);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.shadowFrame = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFrame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowMap, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
    }

    private createMesh(data?: MeshData): GpuMesh {
        const { gl } = this;
        const vao = gl.createVertexArray();
        const buffer = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
        ATTRIBUTES.forEach(([size, type, normalized, offset], location) => {
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, size, gl[type], normalized, VERTEX_BYTES, offset);
        });
        if (data) gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return { vao, buffer, quads: data?.quads ?? 0 };
    }

    /** Replaces the vertices of a mesh that changes: placed blocks, people and particles, or clouds. */
    update(mesh: "placed" | "actors" | "clouds", vertices: Uint8Array, quads: number) {
        const { gl } = this;
        gl.bindBuffer(gl.ARRAY_BUFFER, this[mesh].buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
        this[mesh].quads = quads;
    }

    private drawMesh(mesh: GpuMesh, uniforms: Uniforms, { clock, span, drop }: MeshTiming) {
        if (mesh.quads === 0) return;
        const { gl } = this;
        gl.uniform1f(uniforms.u_clock, clock);
        gl.uniform1f(uniforms.u_span, span);
        gl.uniform1f(uniforms.u_drop, drop);
        gl.bindVertexArray(mesh.vao);
        gl.drawElements(gl.TRIANGLES, mesh.quads * 6, gl.UNSIGNED_INT, 0);
    }

    private shadowCamera(sun: Vec3): Mat4 {
        const middle: Vec3 = [TOWN_CENTRE.x, 26, TOWN_CENTRE.z];
        const forward = sun.map((s) => -s) as Vec3;
        const { right, up } = lookAxes(forward);
        const eye = middle.map((m, i) => m + sun[i] * 90) as Vec3;
        return multiply(orthographic(46, 10, 170), viewMatrix(eye, right, up, forward));
    }

    draw({ camera, daylight, time, town, house, placed }: Frame) {
        const { gl } = this;
        const sun = normalize(daylight.sun);
        const shadowCamera = this.shadowCamera(sun);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tiles);

        // The town as the sun sees it, to know what is in shade.
        const shadow = this.shadows;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFrame);
        gl.viewport(0, 0, this.shadowSize, this.shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(shadow.program);
        gl.uniform1i(shadow.uniforms.u_tiles, 0);
        gl.uniform1f(shadow.uniforms.u_time, time);
        gl.uniformMatrix4fv(shadow.uniforms.u_shadowCamera, false, shadowCamera);
        this.drawMesh(this.town, shadow.uniforms, town);
        this.drawMesh(this.house, shadow.uniforms, house);
        this.drawMesh(this.placed, shadow.uniforms, placed);
        this.drawMesh(this.actors, shadow.uniforms, SETTLED);

        const { program, uniforms } = this.blocks;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.shadowMap);
        gl.uniform1i(uniforms.u_tiles, 0);
        gl.uniform1i(uniforms.u_shadow, 1);
        gl.uniform1f(uniforms.u_shadowStep, 1 / this.shadowSize);
        gl.uniformMatrix4fv(uniforms.u_camera, false, camera);
        gl.uniformMatrix4fv(uniforms.u_shadowCamera, false, shadowCamera);
        gl.uniform3fv(uniforms.u_sun, sun);
        gl.uniform3fv(uniforms.u_sunColour, daylight.sunColour);
        gl.uniform3fv(uniforms.u_skyColour, daylight.skyColour);
        gl.uniform3fv(uniforms.u_groundColour, daylight.groundColour);
        gl.uniform1f(uniforms.u_lamps, daylight.lamps);
        gl.uniform1f(uniforms.u_time, time);
        gl.uniform1f(uniforms.u_alpha, 1);
        gl.uniform1f(uniforms.u_flow, 0);
        this.drawMesh(this.town, uniforms, town);
        this.drawMesh(this.house, uniforms, house);
        this.drawMesh(this.placed, uniforms, placed);
        this.drawMesh(this.actors, uniforms, SETTLED);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(uniforms.u_alpha, 0.98);
        gl.uniform1f(uniforms.u_flow, 1);
        this.drawMesh(this.water, uniforms, town);
        gl.uniform1f(uniforms.u_flow, 0);
        gl.uniform1f(uniforms.u_alpha, 0.9);
        this.drawMesh(this.clouds, uniforms, SETTLED);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
    }

    dispose() {
        const { gl } = this;
        for (const mesh of [this.town, this.water, this.house, this.placed, this.actors, this.clouds]) {
            gl.deleteBuffer(mesh.buffer);
            gl.deleteVertexArray(mesh.vao);
        }
        gl.deleteBuffer(this.indices);
        gl.deleteTexture(this.tiles);
        gl.deleteTexture(this.shadowMap);
        gl.deleteFramebuffer(this.shadowFrame);
        gl.deleteProgram(this.blocks.program);
        gl.deleteProgram(this.shadows.program);
    }
}
