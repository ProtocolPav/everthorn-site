import type { MotionLook } from "@/components/features/map/lib/pin-look.ts";

/** Pins drawn together at one place: a group, or a single pin. */
export interface Cluster<M> {
    members: M[];
    /** Minecraft `[x, z]`. */
    at: number[];
}

/**
 * How something moves while groups split and merge:
 * - `glide`: a pin that only changes place
 * - `continue`: a group that stays, with a new number: it gives a small bounce
 * - `burst`: comes out of a group that split
 * - `form`: a new group, made by pins coming together
 * - `absorb`: a pin or small group flying into another group, and gone after
 * - `fade`: the block of a group that split, and gone after
 */
export type ClusterMotion = "glide" | "continue" | "burst" | "form" | "absorb" | "fade";

interface Move {
    motion: ClusterMotion;
    from: number[];
}

/** Something that's only drawn during the transition. */
interface Leftover<M> extends Move {
    members: M[];
    to: number[];
}

export interface ClusterTransition<M> {
    /** What each new cluster does, in the same order. Undefined when nothing changes for it. */
    moves: (Move | undefined)[];
    leftovers: Leftover<M>[];
}

const samePlace = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];

/** Works out how the old clusters turn into the new ones. */
export function planTransition<M>(before: Cluster<M>[], after: Cluster<M>[]): ClusterTransition<M> {
    const oldOf = new Map<M, Cluster<M>>();
    for (const cluster of before) for (const member of cluster.members) oldOf.set(member, cluster);

    /** Per new cluster: which old ones its members come from. */
    const origins = after.map((cluster) => {
        const carried = new Map<Cluster<M>, M[]>();
        for (const member of cluster.members) {
            const old = oldOf.get(member);
            if (old) carried.set(old, [...(carried.get(old) ?? []), member]);
        }
        return carried;
    });

    // A group carries on as the new group that has most of it, if it's most of that one too
    const continued = new Map<Cluster<M>, number>();
    const continues = after.map((cluster, index) => {
        if (cluster.members.length < 2) return undefined;
        for (const [old, members] of origins[index]) {
            const isMost = members.length * 2 >= old.members.length && members.length * 2 >= cluster.members.length;
            if (old.members.length >= 2 && isMost && !continued.has(old)) {
                continued.set(old, index);
                return old;
            }
        }
        return undefined;
    });

    const leftovers: Leftover<M>[] = [];
    const split = new Set<Cluster<M>>();
    const moves = after.map((cluster, index): Move | undefined => {
        const heirOf = continues[index];
        const sources = [...origins[index]];
        if (sources.length === 0) return undefined;

        if (!heirOf && sources.length === 1) {
            const [[old]] = sources;
            if (old.members.length > 1) {
                split.add(old);
                return { motion: "burst", from: old.at };
            }
            if (cluster.members.length === 1) {
                return samePlace(old.at, cluster.at) ? undefined : { motion: "glide", from: old.at };
            }
        }

        for (const [old, members] of sources) {
            if (old !== heirOf) leftovers.push({ motion: "absorb", members, from: old.at, to: cluster.at });
        }
        if (!heirOf) return { motion: "form", from: cluster.at };
        const sameNumber = heirOf.members.length === cluster.members.length;
        if (sameNumber) return samePlace(heirOf.at, cluster.at) ? undefined : { motion: "glide", from: heirOf.at };
        return { motion: "continue", from: heirOf.at };
    });

    for (const old of split) {
        if (!continued.has(old)) leftovers.push({ motion: "fade", members: old.members, from: old.at, to: old.at });
    }
    return { moves, leftovers };
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 2;

/** Overshoots a little before it settles. */
function settle(t: number) {
    const overshoot = 1.7;
    return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
}

/** When a new group starts to appear: its first pins are arriving. */
const FORM_AT = 0.35;

/** How far along its way it is, at `t` (0 to 1) of the transition. */
export function travelled(motion: ClusterMotion, t: number): number {
    // What gets absorbed speeds up, as if it's pulled in
    return motion === "absorb" ? easeIn(clamp(t / 0.8)) : easeOut(t);
}

/** How it looks at `t` (0 to 1) of the transition. */
export function motionLook(motion: ClusterMotion, t: number): MotionLook {
    const still = { scale: 1, lift: 0, opacity: 1 };
    switch (motion) {
        case "glide":
            return still;
        case "continue":
            return { ...still, scale: 1 + 0.16 * Math.sin(Math.PI * t) };
        case "burst":
            return { ...still, scale: 0.4 + 0.6 * settle(t), opacity: clamp(t * 5) };
        case "form": {
            const formed = clamp((t - FORM_AT) / (1 - FORM_AT));
            return { ...still, scale: 0.5 + 0.5 * settle(formed), opacity: clamp(formed * 4) };
        }
        case "absorb": {
            const along = clamp(t / 0.8);
            return { ...still, scale: 1 - 0.5 * easeIn(along), opacity: clamp((1 - along) * 3) };
        }
        case "fade":
            return { ...still, scale: 1 - 0.5 * clamp(t / 0.45), opacity: 1 - clamp(t / 0.45) };
    }
}
