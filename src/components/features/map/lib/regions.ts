import { roomsForName, wander, type NameRoom } from "@/components/features/map/lib/land-shapes.ts";
import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";
import { isRegionShown } from "@/components/features/map/lib/region-scale.ts";
import { isInParts, liesIn, outlinesOf, sidesOf, sizeOf } from "@/components/features/map/lib/region-shape.ts";
import type { Corner, Region, RegionPart } from "@/components/features/map/types";

/** The closest whole OL zoom at which all of a region's pins disappear into its name. */
export const GATHERED_UP_TO = fromLegacyZoom(-3);

export interface RegionShape {
    region: Region;
    /** How much land it has, in blocks. */
    size: number;
    /** It's inside another region, so it only shows up close (see `region-scale.ts`). */
    waits: boolean;
    /** The border as it's drawn. It goes through all of the region's corners. */
    border: RegionPart[];
    /** Where its name goes, and how wide it can be. */
    name: NameRoom;
    /** Good spots for its name, best first. */
    nameRooms: NameRoom[];
}

/** The same for a side in both directions, so both neighbours find it. */
const sideKey = (a: Corner, b: Corner) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]).join();

/** How far each side strays. Neighbours that share one take the smaller of the two, so it stays one line. */
function findReaches(regions: Region[]) {
    const reaches = new Map<string, number>();
    for (const { parts, style } of regions) {
        for (const side of outlinesOf(parts).flatMap(sidesOf)) {
            const key = sideKey(...side);
            reaches.set(key, Math.min(style.wander, reaches.get(key) ?? Infinity));
        }
    }
    return (from: Corner, to: Corner) => reaches.get(sideKey(from, to)) ?? 0;
}

/** Borders and names are a lot of work, and only change with their region or with what's around it. */
const borders = new WeakMap<Region, { reaches: string; border: RegionPart[] }>();
const rooms = new WeakMap<Region, { from: unknown[]; nameRooms: NameRoom[] }>();

function borderOf(region: Region, reachOf: (from: Corner, to: Corner) => number): RegionPart[] {
    const reaches = outlinesOf(region.parts).flatMap(sidesOf).map(([from, to]) => reachOf(from, to)).join();
    const known = borders.get(region);
    if (known?.reaches === reaches) return known.border;
    const border = region.parts.map(({ outline, holes }) => ({
        outline: wander(outline, reachOf),
        holes: holes.map((hole) => wander(hole, reachOf)),
    }));
    borders.set(region, { reaches, border });
    return border;
}

function nameRoomsOf(region: Region, border: RegionPart[], inner: RegionPart[][], pins: number[][]): NameRoom[] {
    const from = [border, pins, ...inner];
    const known = rooms.get(region);
    if (known && known.from.length === from.length && known.from.every((part, i) => part === from[i])) return known.nameRooms;
    const nameRooms = roomsForName(border, region.name.length || 1, pins, inner.flat());
    rooms.set(region, { from, nameRooms });
    return nameRooms;
}

/**
 * These regions, largest first, with their names where they cover few of these pins (Minecraft `[x, z]`).
 * With `showsAll`, those inside others don't wait until you're close.
 */
export function shapeRegions(regions: Region[], pins: number[][], showsAll = false): RegionShape[] {
    const reachOf = findReaches(regions);
    const shaped = regions
        .map((region) => ({ region, border: borderOf(region, reachOf), size: sizeOf(region.parts) }))
        .sort((a, b) => b.size - a.size);
    return shaped.map(({ region, border, size }, i) => {
        const waits = !showsAll && shaped.slice(0, i).some((other) => liesIn(region.parts, other.region.parts));
        const inner = shaped.slice(i + 1).filter((other) => liesIn(other.region.parts, region.parts));
        const nameRooms = nameRoomsOf(region, border, inner.map((other) => other.border), pins);
        const { x, z, width } = nameRooms[0] ?? { x: 0, z: 0, width: 0 };
        const [nameX, nameZ] = region.name_spot ?? [x, z];
        return { region, size, waits, border, name: { x: nameX, z: nameZ, width }, nameRooms };
    });
}

/** The regions a spot is in, by the border you see on the map. The innermost first. */
export function regionsAt(spot: number[], regions: RegionShape[]): RegionShape[] {
    return regions.filter(({ border }) => isInParts(spot, border)).reverse();
}

/** The region that decides what happens to a pin. One that isn't shown yet has no groups of its own. */
export function pinRegionAt(spot: number[], regions: RegionShape[], resolution = 0): RegionShape | undefined {
    return regionsAt(spot, regions).find(
        (shape) => shape.region.pins === "loose" || (shape.region.pins !== "around" && isRegionShown(shape, resolution)),
    );
}
