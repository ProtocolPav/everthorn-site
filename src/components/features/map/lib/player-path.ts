/** Where someone went without a break, as Minecraft `[x, z]`, oldest first. */
export interface PathStretch {
    dimension: string;
    points: [number, number][];
}

export interface PathStep {
    x: number;
    z: number;
    dimension: string;
}

/** Further than this between two positions, in blocks, is a teleport. */
const FURTHEST_STEP = 150;
/** Over two hours of walking. */
const MOST_POINTS = 8000;

/** The path with one more position, or with a break when there's none because they're offline. */
export function extendPath(path: PathStretch[], step: PathStep | null): PathStretch[] {
    const last = path.at(-1);
    if (!step) return last?.points.length ? [...path, { dimension: last.dimension, points: [] }] : path;

    const { x, z, dimension } = step;
    const from = last?.points.at(-1);
    if (last && from && last.dimension === dimension) {
        const distance = Math.hypot(x - from[0], z - from[1]);
        if (distance === 0) return path;
        if (distance <= FURTHEST_STEP) return forgetOldest([...path.slice(0, -1), { dimension, points: [...last.points, [x, z]] }]);
    }
    const stretches = last && !from ? path.slice(0, -1) : path;
    return forgetOldest([...stretches, { dimension, points: [[x, z]] }]);
}

function forgetOldest(path: PathStretch[]): PathStretch[] {
    const count = path.reduce((sum, { points }) => sum + points.length, 0);
    if (count <= MOST_POINTS) return path;
    const [oldest, ...rest] = path;
    return oldest.points.length > 1 ? [{ ...oldest, points: oldest.points.slice(1) }, ...rest] : rest;
}
