/** A map layer on the screen. All but the lowest one are falling into place on top of the others. */
export interface StackedLayer {
    key: number;
    layer: string;
    /** Its first pieces are on their way, so it can't be taken back unnoticed. */
    falling: boolean;
}

/** Puts a newly picked layer on top. One that was still loading is dropped. */
export function pickLayer(stack: StackedLayer[], layer: string): StackedLayer[] {
    if (stack[stack.length - 1].layer === layer) return stack;
    const seen = stack.filter((entry, index) => index === 0 || entry.falling);
    if (seen[seen.length - 1].layer === layer) return seen;
    const key = Math.max(...stack.map((entry) => entry.key)) + 1;
    return [...seen, { key, layer, falling: false }];
}

export function startFalling(stack: StackedLayer[], key: number): StackedLayer[] {
    return stack.map((entry) => (entry.key === key ? { ...entry, falling: true } : entry));
}

/** Once a layer has landed, nothing under it can be seen. */
export function land(stack: StackedLayer[], key: number): StackedLayer[] {
    const index = stack.findIndex((entry) => entry.key === key);
    return index <= 0 ? stack : stack.slice(index);
}
