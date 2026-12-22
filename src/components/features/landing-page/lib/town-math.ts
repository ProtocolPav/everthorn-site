/** The little matrix maths the town needs. Matrices are column-major, as WebGL reads them. */
export type Vec3 = [number, number, number];
export type Mat4 = Float32Array;

export function normalize([x, y, z]: Vec3): Vec3 {
    const length = Math.hypot(x, y, z) || 1;
    return [x / length, y / length, z / length];
}

function cross(a: Vec3, b: Vec3): Vec3 {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function mix(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

export function mixVec(a: Vec3, b: Vec3, t: number): Vec3 {
    return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

export function clamp(value: number, low = 0, high = 1): number {
    return Math.max(low, Math.min(high, value));
}

export function smooth(t: number): number {
    const c = clamp(t);
    return c * c * (3 - 2 * c);
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return out;
}

/** A view matrix from an eye position and its three axes. */
export function viewMatrix(eye: Vec3, right: Vec3, up: Vec3, forward: Vec3): Mat4 {
    return new Float32Array([
        right[0], up[0], -forward[0], 0,
        right[1], up[1], -forward[1], 0,
        right[2], up[2], -forward[2], 0,
        -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
    ]);
}

/** Perspective with a lens shift, so the subject can sit beside the text without turning the camera. */
export function perspective(tanHalf: number, aspect: number, near: number, far: number, shift: [number, number]): Mat4 {
    const depth = near - far;
    return new Float32Array([
        1 / (tanHalf * aspect), 0, 0, 0,
        0, 1 / tanHalf, 0, 0,
        -shift[0], -shift[1], (near + far) / depth, -1,
        0, 0, (2 * near * far) / depth, 0,
    ]);
}

export function orthographic(half: number, near: number, far: number): Mat4 {
    return new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}

/** The axes of a camera looking along `forward`. */
export function lookAxes(forward: Vec3): { right: Vec3; up: Vec3 } {
    const right = normalize(cross(forward, [0, 1, 0]));
    return { right, up: cross(right, forward) };
}
