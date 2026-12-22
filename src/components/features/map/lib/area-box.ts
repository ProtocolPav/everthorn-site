/** A rectangle of whole blocks. Every side is still inside it. */
export interface AreaBox {
    west: number;
    north: number;
    east: number;
    south: number;
}

/** The sides that move along with the pointer: one, or two at a corner. */
export interface BoxSides {
    x?: "west" | "east";
    z?: "north" | "south";
}

const REACH_PX = 8;
const TOUCH_REACH_PX = 16;

/** Between two points on the map, in any order. */
export function boxBetween(a: number[], b: number[]): AreaBox {
    const [ax, az, bx, bz] = [a[0], a[1], b[0], b[1]].map(Math.floor);
    return { west: Math.min(ax, bx), north: Math.min(az, bz), east: Math.max(ax, bx), south: Math.max(az, bz) };
}

/** Its outline on the map, around the outermost blocks: `[minX, minZ, maxX, maxZ]`. */
export function boxOutline({ west, north, east, south }: AreaBox): [number, number, number, number] {
    return [west, north, east + 1, south + 1];
}

export function boxSize({ west, north, east, south }: AreaBox): string {
    return `${east - west + 1} × ${south - north + 1} blocks`;
}

/** The sides that can be grabbed at a point, or `null` where the map is dragged. */
export function sidesAt(box: AreaBox, [x, z]: number[], resolution: number, isTouch = false): BoxSides | null {
    const reach = (isTouch ? TOUCH_REACH_PX : REACH_PX) * resolution;
    const [minX, minZ, maxX, maxZ] = boxOutline(box);
    if (x < minX - reach || x > maxX + reach || z < minZ - reach || z > maxZ + reach) return null;
    // On a small area both sides can be in reach
    const nearest = <T,>(at: number, low: number, high: number, sides: [T, T]) => {
        const side = Math.abs(at - low) < Math.abs(at - high) ? 0 : 1;
        return Math.abs(at - [low, high][side]) <= reach ? sides[side] : undefined;
    };
    const sides: BoxSides = { x: nearest(x, minX, maxX, ["west", "east"]), z: nearest(z, minZ, maxZ, ["north", "south"]) };
    return sides.x || sides.z ? sides : null;
}

/** Moves the grabbed sides to a point. Past the opposite side, the area turns over. */
export function moveSides(box: AreaBox, sides: BoxSides, [x, z]: number[]): AreaBox {
    const [minX, minZ, maxX, maxZ] = boxOutline(box);
    const between = (fixed: number, at: number): [number, number] => {
        const moved = Math.round(at);
        // At least one block
        if (moved === fixed) return [fixed, fixed];
        return moved < fixed ? [moved, fixed - 1] : [fixed, moved - 1];
    };
    const [west, east] = sides.x ? between(sides.x === "west" ? maxX : minX, x) : [box.west, box.east];
    const [north, south] = sides.z ? between(sides.z === "north" ? maxZ : minZ, z) : [box.north, box.south];
    return { west, north, east, south };
}

export function sidesCursor({ x, z }: BoxSides): string {
    if (!z) return "ew-resize";
    if (!x) return "ns-resize";
    return (x === "west") === (z === "north") ? "nwse-resize" : "nesw-resize";
}
