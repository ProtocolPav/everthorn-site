export const PINS_PER_ROW = 3;
/** The height of a pin with its name (`h-21`). */
export const PIN_HEIGHT = 84;
/** Room left under the last row (`pb-5`), which the lowest pins reach into. */
export const ROOM_BELOW = 20;

/**
 * How far each pin stands from its place in the grid, in pixels right and down, so the pins look
 * placed on a map rather than lined up. Names must not touch each other or the edges: the tests check.
 */
const SCATTER = [
    [-2, 5],
    [-3, 14],
    [1, -3],
    [8, 9],
    [6, 18],
    [-7, 2],
];

export function scatterOf(index: number) {
    const [x, y] = SCATTER[index % SCATTER.length];
    return { x, y };
}

/** Where the middle of a pin and its name is in a scene of this width, in pixels. */
export function spotOf(index: number, width: number) {
    const { x, y } = scatterOf(index);
    return {
        x: ((index % PINS_PER_ROW) + 0.5) * (width / PINS_PER_ROW) + x,
        y: (Math.floor(index / PINS_PER_ROW) + 0.5) * PIN_HEIGHT + y,
    };
}
