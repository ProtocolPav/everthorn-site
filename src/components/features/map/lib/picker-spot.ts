/** A block that's being picked, with the area around it. Without a radius it's only the block. */
export interface PickedSpot {
    x: number;
    z: number;
    /** In blocks. 0 for a single block. */
    radius: number;
}

/** A new area. About as large as a house with its garden. */
export const FIRST_RADIUS = 20;

/** How far from the middle or the edge it can still be grabbed, in px. Fingers need more. */
const REACH = { mouse: 12, touch: 22 };
/** What an area takes up when the map opens on it, in px. */
const AREA_PX = 300;
const SPOTS_PX = 500;

/** The block under a point on the map. */
export function blockAt([x, z]: number[]): { x: number; z: number } {
    return { x: Math.floor(x), z: Math.floor(z) };
}

/** The middle of a block, where it's drawn. */
export function middleOf({ x, z }: { x: number; z: number }): [number, number] {
    return [x + 0.5, z + 0.5];
}

/** From this radius on the screen the edge can be grabbed next to the middle, in px. */
const ROOM_PX = 28;

/** Whether an area is large enough on the screen to resize it. */
export function canResize(radius: number, resolution: number): boolean {
    return radius / resolution >= ROOM_PX;
}

/** The part of a spot at a point on the map. An area that's small on the screen can only be moved. */
export function grabAt(spot: PickedSpot, at: number[], resolution: number, touch = false): "middle" | "edge" | null {
    const [x, z] = middleOf(spot);
    const distance = Math.hypot(at[0] - x, at[1] - z) / resolution;
    const radius = spot.radius / resolution;
    const reach = touch ? REACH.touch : REACH.mouse;
    // Where both are in reach, the nearest
    const isEdge = canResize(spot.radius, resolution) && Math.abs(distance - radius) < distance;
    if (!isEdge) return distance <= reach ? "middle" : null;
    return Math.abs(distance - radius) <= reach ? "edge" : null;
}

/** Clicking this close to a spot means that one, in px. */
const NEAR_PX = 14;

interface NamedSpot {
    id: string;
    at: { x: number; z: number } | null;
    dimension: string;
}

/** The spot at a point on the map, besides the active one. */
export function nearestSpot<T extends NamedSpot>(spots: T[], activeId: string | undefined, dimension: string | undefined, at: number[], resolution: number): T | null {
    let nearest: T | null = null;
    let closest = NEAR_PX;
    for (const spot of spots) {
        if (!spot.at || spot.id === activeId || spot.dimension !== dimension) continue;
        const [x, z] = middleOf(spot.at);
        const distance = Math.hypot(at[0] - x, at[1] - z) / resolution;
        if (distance > closest) continue;
        nearest = spot;
        closest = distance;
    }
    return nearest;
}

/** The area around a point on the map. The smallest, when they overlap. */
export function areaAt<T extends NamedSpot & { radius: number | null }>(spots: T[], dimension: string | undefined, at: number[]): T | null {
    let smallest: T | null = null;
    for (const spot of spots) {
        if (!spot.at || !spot.radius || spot.dimension !== dimension) continue;
        const [x, z] = middleOf(spot.at);
        if (Math.hypot(at[0] - x, at[1] - z) > spot.radius) continue;
        if (!smallest?.radius || spot.radius < smallest.radius) smallest = spot;
    }
    return smallest;
}

/** The radius that puts the edge at a point on the map. */
export function radiusTo(spot: PickedSpot, at: number[]): number {
    const [x, z] = middleOf(spot);
    return Math.max(1, Math.round(Math.hypot(at[0] - x, at[1] - z)));
}

/** The point on the edge in the direction of another one. */
export function edgeTowards(spot: PickedSpot, at: number[]): [number, number] {
    const [x, z] = middleOf(spot);
    const angle = Math.atan2(at[1] - z, at[0] - x);
    return [x + Math.cos(angle) * spot.radius, z + Math.sin(angle) * spot.radius];
}

const RESIZE_CURSORS = ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"];

/** The arrows that point away from the middle. */
export function resizeCursor(spot: PickedSpot, at: number[]): string {
    const [x, z] = middleOf(spot);
    const eighths = Math.round(Math.atan2(at[1] - z, at[0] - x) / (Math.PI / 4));
    return RESIZE_CURSORS[(eighths + 8) % 4];
}

/** On the scale of the `?zoom=` link, where 0 is one block per pixel. */
function zoomToFit(blocks: number, px: number, closest: number): number {
    return Math.min(closest, Math.max(-3, Math.floor(Math.log2(px / Math.max(1, blocks)))));
}

/** Where the picker opens: on the spot, else around the other spots, else at spawn. */
export function openingView(spot: PickedSpot | null, others: PickedSpot[]): { x: number; z: number; zoom: number } {
    if (spot) return { x: spot.x, z: spot.z, zoom: spot.radius > 0 ? zoomToFit(spot.radius * 2, AREA_PX, 2) : 1 };
    if (others.length === 0) return { x: 0, z: 0, zoom: -1 };
    const [west, east] = [Math.min(...others.map(({ x, radius }) => x - radius)), Math.max(...others.map(({ x, radius }) => x + radius))];
    const [north, south] = [Math.min(...others.map(({ z, radius }) => z - radius)), Math.max(...others.map(({ z, radius }) => z + radius))];
    return { x: (west + east) / 2, z: (north + south) / 2, zoom: zoomToFit(Math.max(east - west, south - north), SPOTS_PX, 1) };
}
