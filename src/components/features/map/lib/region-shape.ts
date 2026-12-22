import { isInside } from "@/components/features/map/lib/regions.ts";
import type { Region } from "@/components/features/map/types";

type Corner = Region["polygon"][number];

/** An OpenLayers ring as a region's corners: on whole blocks, without the last one, which repeats the first. */
export function cornersOf(ring: number[][]): Corner[] {
    const corners = ring.map(([x, z]): Corner => [Math.round(x), Math.round(z)]);
    const isRepeated = (corner: Corner, i: number) => {
        const next = corners[(i + 1) % corners.length];
        return corner[0] === next[0] && corner[1] === next[1];
    };
    return corners.filter((corner, i) => !isRepeated(corner, i));
}

/** The other way around. */
export function ringOf(corners: Corner[]): number[][] {
    return [...corners, corners[0]];
}

export function sameCorners(a: Corner[], b: Corner[]): boolean {
    return a.length === b.length && a.every(([x, z], i) => x === b[i][0] && z === b[i][1]);
}

/** The region with this spot between its corners. The one being edited wins where regions overlap. */
export function pickRegion(spot: number[], regions: Region[], editedId: string | null): Region | undefined {
    const hit = regions.filter(({ polygon }) => isInside(spot, polygon));
    return hit.find(({ id }) => id === editedId) ?? hit[0];
}
