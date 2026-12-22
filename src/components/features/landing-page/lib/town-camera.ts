import { clamp, lookAxes, mix, mixVec, multiply, perspective, viewMatrix, type Mat4, type Vec3 } from "@/components/features/landing-page/lib/town-math.ts";

/** One framing of the town. The camera is far away with a narrow lens, so the town looks like a model on a table. */
export interface Shot {
    /** What the camera looks at, in blocks. */
    target: Vec3;
    /** Degrees around the town: 0 looks from +z, 90 from +x. */
    yaw: number;
    /** Degrees above the horizon. */
    pitch: number;
    /** At least this many blocks fit across and down the screen. */
    width: number;
    height: number;
    /** Moves the subject away from the middle of the screen, in half-screens. */
    shift: [number, number];
    /** 0 dawn, 1 day, 2 sunset, 3 night, 4 dawn again. */
    hour: number;
}

export interface Camera {
    eye: Vec3;
    forward: Vec3;
    right: Vec3;
    up: Vec3;
    matrix: Mat4;
    aspect: number;
    shift: [number, number];
}

const TAN_HALF = Math.tan((13 * Math.PI) / 180);

export function mixShots(a: Shot, b: Shot, t: number): Shot {
    return {
        target: mixVec(a.target, b.target, t),
        yaw: mix(a.yaw, b.yaw, t),
        pitch: mix(a.pitch, b.pitch, t),
        width: mix(a.width, b.width, t),
        height: mix(a.height, b.height, t),
        shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)],
        hour: mix(a.hour, b.hour, t),
    };
}

export function cameraFor(shot: Shot, aspect: number): Camera {
    const yaw = (shot.yaw * Math.PI) / 180;
    const pitch = (clamp(shot.pitch, 4, 80) * Math.PI) / 180;
    const distance = Math.max(shot.width / (2 * TAN_HALF * aspect), shot.height / (2 * TAN_HALF));
    const forward: Vec3 = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const eye = shot.target.map((t, i) => t - forward[i] * distance) as Vec3;
    const { right, up } = lookAxes(forward);
    const projection = perspective(TAN_HALF, aspect, Math.max(1, distance - 110), distance + 160, shot.shift);
    return { eye, forward, right, up, aspect, shift: shot.shift, matrix: multiply(projection, viewMatrix(eye, right, up, forward)) };
}

/** Where a place in the town is on the screen, from -1 to 1 on both axes (y up). */
export function toScreen({ matrix: m }: Camera, [x, y, z]: Vec3): [number, number] {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
}

/** The direction from the camera through a point on the screen. */
export function rayThrough({ forward, right, up, aspect, shift }: Camera, [x, y]: [number, number]): Vec3 {
    const across = (x - shift[0]) * TAN_HALF * aspect;
    const down = (y - shift[1]) * TAN_HALF;
    return forward.map((f, i) => f + right[i] * across + up[i] * down) as Vec3;
}
