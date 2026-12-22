/** Places in the block town that the plan, the people and the camera all need to agree on. */

type Spot = [number, number, number];

/** The first layer of air above the grass: where people stand. */
export const GROUND = 26;

export const TOWN_CENTRE = { x: 40, z: 40 } as const;

/** The square, with the cherry tree in the middle. */
export const PLAZA = { x: 40, z: 42, radius: 7 } as const;

/** The empty plot at the front of the island, and the house that gets built on it. */
export const PLOT: Record<"x0" | "z0" | "x1" | "z1", number> = { x0: 49, z0: 49, x1: 61, z1: 61 };
export const YOUR_HOUSE = { x: 52, z: 51, w: 7, d: 6 } as const;

/** The quest board's left post. */
export const QUEST_BOARD = { x: 32, z: 37 } as const;

export const WINDMILL_HUB: Spot = [17.5, GROUND + 9.5, 52.4];

/** Where smoke rises from. */
export const CHIMNEYS: Spot[] = [[27.5, GROUND + 13, 45.5], [57.5, GROUND + 12.2, 33.5]];
export const YOUR_CHIMNEY: Spot = [57.5, GROUND + 9.4, 52.5];

/** Where fireworks are launched from, behind the square. */
export const FIREWORK_SPOTS: Spot[] = [[34, GROUND + 18, 30], [48, GROUND + 22, 24], [56, GROUND + 17, 34], [26, GROUND + 20, 42]];
