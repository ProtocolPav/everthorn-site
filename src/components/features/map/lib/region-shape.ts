import type { Corner, Region, RegionPart } from "@/components/features/map/types";

function isInside([x, z]: number[], outline: Corner[]) {
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [toX, toZ] = outline[i];
        const [fromX, fromZ] = outline[j];
        if (toZ > z !== fromZ > z && x < ((fromX - toX) * (z - toZ)) / (fromZ - toZ) + toX) inside = !inside;
    }
    return inside;
}

/** A spot in a hole isn't in the region. */
export function isInParts(spot: number[], parts: RegionPart[]) {
    return parts.some(({ outline, holes }) => isInside(spot, outline) && !holes.some((hole) => isInside(spot, hole)));
}

/** Every outline of a region: around its parts, and around their holes. */
export function outlinesOf(parts: RegionPart[]): Corner[][] {
    return parts.flatMap(({ outline, holes }) => [outline, ...holes]);
}

/** An outline's sides, each from one corner to the next. */
export function sidesOf(outline: Corner[]): [Corner, Corner][] {
    return outline.map((corner, i) => [corner, outline[(i + 1) % outline.length]]);
}

/** How many blocks an outline goes around. */
function areaOf(outline: Corner[]) {
    return Math.abs(sidesOf(outline).reduce((sum, [[x, z], [toX, toZ]]) => sum + x * toZ - toX * z, 0)) / 2;
}

/** How large a region is, in blocks. */
export function sizeOf(parts: RegionPart[]) {
    return parts.reduce((sum, { outline, holes }) => sum + areaOf(outline) - holes.reduce((gone, hole) => gone + areaOf(hole), 0), 0);
}

/** Whether a region is inside another one. Its border may stick out a little. */
export function liesIn(inner: RegionPart[], outer: RegionPart[]) {
    const corners = inner.flatMap(({ outline }) => outline);
    return corners.filter((corner) => isInParts(corner, outer)).length > corners.length / 2;
}

/** An OpenLayers ring as corners: on whole blocks, without the last one, which repeats the first. */
export function cornersOf(ring: number[][]): Corner[] {
    const corners = ring.map(([x, z]): Corner => [Math.round(x), Math.round(z)]);
    const isRepeated = (corner: Corner, i: number) => {
        const next = corners[(i + 1) % corners.length];
        return corner[0] === next[0] && corner[1] === next[1];
    };
    return corners.filter((corner, i) => !isRepeated(corner, i));
}

/** A region's parts as the coordinates of an OpenLayers `MultiPolygon`. */
export function toPolygons(parts: RegionPart[]): number[][][][] {
    return parts.map(({ outline, holes }) => [outline, ...holes].map((corners) => [...corners, corners[0]]));
}

/** The other way around. Leaves out what has become too small. */
export function fromPolygons(polygons: number[][][][]): RegionPart[] {
    return polygons.flatMap((rings) => {
        const [outline, ...holes] = rings.map(cornersOf);
        return outline.length < 3 ? [] : [{ outline, holes: holes.filter((hole) => hole.length >= 3) }];
    });
}

export function sameParts(a: RegionPart[], b: RegionPart[]) {
    return JSON.stringify(a) === JSON.stringify(b);
}

/** The region with this spot between its corners. The smallest one, so a region inside another can be picked. */
export function pickRegion(spot: number[], regions: Region[]): Region | undefined {
    return regions.filter(({ parts }) => isInParts(spot, parts)).sort((a, b) => sizeOf(a.parts) - sizeOf(b.parts))[0];
}

/** Corners this close to a side are on it, in blocks. They're on whole blocks, so they can be just off a slanted one. */
const ON_SIDE = 1.5;

function isOnSide([x, z]: Corner, outline: Corner[]) {
    return sidesOf(outline).some(([[fromX, fromZ], [toX, toZ]]) => {
        const [sideX, sideZ] = [toX - fromX, toZ - fromZ];
        const along = Math.min(1, Math.max(0, ((x - fromX) * sideX + (z - fromZ) * sideZ) / (sideX ** 2 + sideZ ** 2 || 1)));
        return Math.hypot(fromX + sideX * along - x, fromZ + sideZ * along - z) <= ON_SIDE;
    });
}

/** Whether two outlines cross. Touching is fine. */
function crosses(a: Corner[], b: Corner[]) {
    const side = ([[x, z], [toX, toZ]]: [Corner, Corner], spot: Corner) => (toX - x) * (spot[1] - z) - (toZ - z) * (spot[0] - x);
    return sidesOf(a).some((one) =>
        sidesOf(b).some((other) => {
            const touches = one.some((corner) => isOnSide(corner, other)) || other.some((corner) => isOnSide(corner, one));
            return !touches && side(one, other[0]) * side(one, other[1]) < 0 && side(other, one[0]) * side(other, one[1]) < 0;
        }),
    );
}

const hasCornerIn = (corners: Corner[], outline: Corner[]) =>
    corners.some((corner) => isInside(corner, outline) && !isOnSide(corner, outline));

const overlaps = (a: Corner[], b: Corner[]) => crosses(a, b) || hasCornerIn(a, b) || hasCornerIn(b, a);

/** Cuts a hole. Null when it isn't inside one part, or runs into another hole. */
export function cutHole(parts: RegionPart[], hole: Corner[]): RegionPart[] | null {
    const index = parts.findIndex(
        ({ outline, holes }) =>
            hole.every((corner) => isInside(corner, outline) || isOnSide(corner, outline)) &&
            !crosses(hole, outline) &&
            !holes.some((other) => overlaps(hole, other)),
    );
    if (index === -1) return null;
    return parts.map((part, i) => (i === index ? { ...part, holes: [...part.holes, hole] } : part));
}

/** Adds land apart from the rest, also inside a hole. Null when it runs into the other parts. */
export function addPart(parts: RegionPart[], outline: Corner[]): RegionPart[] | null {
    const isTaken = parts.some((part) => {
        const isInHole = part.holes.some(
            (hole) => outline.every((corner) => isInside(corner, hole) || isOnSide(corner, hole)) && !crosses(outline, hole),
        );
        return !isInHole && overlaps(outline, part.outline);
    });
    return isTaken ? null : [...parts, { outline, holes: [] }];
}

/** Whether there's a hole or a separate part to take away. */
export function canErase(parts: RegionPart[]) {
    return parts.length > 1 || parts.some(({ holes }) => holes.length > 0);
}

/** Fills the hole at a spot, or takes away the part there. Null when there's neither, or it's the only part. */
export function eraseAt(parts: RegionPart[], spot: number[]): RegionPart[] | null {
    // Land inside a hole comes before the hole around it
    const partIndex = parts.findIndex((part) => isInParts(spot, [part]));
    if (partIndex !== -1) return parts.length > 1 ? parts.filter((_, i) => i !== partIndex) : null;
    const holed = parts.find(({ holes }) => holes.some((hole) => isInside(spot, hole)));
    if (!holed) return null;
    return parts.map((part) => (part === holed ? { ...part, holes: part.holes.filter((hole) => !isInside(spot, hole)) } : part));
}
