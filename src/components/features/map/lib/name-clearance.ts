import { BLOCK_SIZE } from "@/components/features/map/lib/cluster-radius.ts";

type Spot = number[];

/** The room a name takes up, in blocks from its middle. */
export interface NameBox {
    x: number;
    z: number;
    halfWidth: number;
    halfHeight: number;
}

interface Group<T, H> {
    members: T[];
    at: Spot;
    /** The region its pins belong to, or `null`. It stays in there if it can. */
    home: H;
}

interface Surroundings<H> {
    names: NameBox[];
    /** Pins that show on their own. A group rather doesn't move onto one. */
    pins: Spot[];
    /** Blocks per pixel. */
    resolution: number;
    homeAt: (spot: Spot) => H;
}

/** Space between a group and a name, in px. */
const GAP = 4;

/** Where a group can go, in px from where it is, the closest first. */
const STEPS = Array.from({ length: 24 }, (_, ring) => (ring + 1) * 8).flatMap((distance) =>
    Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2;
        return [Math.cos(angle) * distance, Math.sin(angle) * distance];
    }),
);

/**
 * Slides groups off the names of regions, to the closest free spot in their own region. A group is only roughly
 * where its pins are, so it can move a little. Groups that don't fit there join the closest one that does.
 */
export function clearNames<T, H>(groups: Group<T, H>[], { names, pins, resolution, homeAt }: Surroundings<H>): Group<T, H>[] {
    const isNear = (a: Spot, b: Spot, px: number) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) < px * resolution;
    const edge = (BLOCK_SIZE / 2 + GAP) * resolution;
    const isOnName = ([x, z]: Spot) =>
        names.some((name) => Math.abs(name.x - x) < name.halfWidth + edge && Math.abs(name.z - z) < name.halfHeight + edge);

    const placed = groups.filter(({ at }) => !isOnName(at));
    const inTheWay = groups.filter(({ at }) => isOnName(at)).sort((a, b) => b.members.length - a.members.length);
    const isFree = (spot: Spot) => !isOnName(spot) && !placed.some(({ at }) => isNear(at, spot, BLOCK_SIZE + 1));
    const freeSpots = (at: Spot) => STEPS.map(([x, z]) => [at[0] + x * resolution, at[1] + z * resolution]).filter(isFree);

    const stuck = new Map<H, Group<T, H>>();
    for (const group of inTheWay) {
        const spots = freeSpots(group.at).filter((spot) => homeAt(spot) === group.home);
        const spot = spots.find((free) => !pins.some((pin) => isNear(pin, free, BLOCK_SIZE / 2))) ?? spots[0];
        if (spot) {
            placed.push({ ...group, at: spot });
            continue;
        }
        const other = stuck.get(group.home);
        stuck.set(group.home, other ? { ...other, members: [...other.members, ...group.members] } : group);
    }

    for (const group of stuck.values()) {
        const distance = ({ at }: Group<T, H>) => Math.hypot(at[0] - group.at[0], at[1] - group.at[1]);
        const [closest] = placed.filter(({ home }) => home === group.home).sort((a, b) => distance(a) - distance(b));
        if (closest) placed[placed.indexOf(closest)] = { ...closest, members: [...closest.members, ...group.members] };
        // The name fills its whole region, so next to it is better than on it
        else placed.push({ ...group, at: freeSpots(group.at)[0] ?? group.at });
    }
    return placed;
}
