import { effectOf, type EffectId } from "@/components/features/map/lib/effects.ts";

interface Lap {
    x: number;
    z: number;
    /** In seconds. Below 0 it hasn't started yet. */
    age: number;
    seed: number;
}

/** What can be seen: its middle, and how far it goes from there, in blocks. */
export interface Sight {
    center: readonly number[];
    reach: readonly number[];
    /** How brightly a town is lit at a spot, 0 to 1. */
    townAt: (x: number, z: number) => number;
}

/** From here on a spot is in a town. */
const IN_TOWN = 0.35;

/** Flocks, fireworks and all others that come again and again. They always come where the visitor is looking. */
export class LapCounter {
    private readonly laps = new Map<EffectId, Lap[]>();

    advance(ids: readonly EffectId[], seconds: number, sight: Sight) {
        for (const id of this.laps.keys()) if (!ids.includes(id)) this.laps.delete(id);
        for (const id of ids) {
            const { laps } = effectOf(id);
            if (!laps) continue;
            const all = this.laps.get(id) ?? Array.from({ length: laps.slots }, (_, i) => this.start(id, sight, (-i * laps.seconds) / laps.slots));
            this.laps.set(
                id,
                all.map((lap) => {
                    const age = lap.age + seconds;
                    // One that waits for its turn comes to where the visitor looks by then
                    if (age >= laps.seconds || (lap.age < 0 && age >= 0)) return this.start(id, sight, 0);
                    return { ...lap, age };
                }),
            );
        }
    }

    private start(id: EffectId, { center, reach, townAt }: Sight, age: number): Lap {
        const { laps } = effectOf(id);
        const seed = Math.random();
        if (laps?.at === "middle") return { x: center[0], z: center[1], age, seed };
        const spots = Array.from({ length: 40 }, () => ({
            x: center[0] + (Math.random() - 0.5) * 1.5 * reach[0],
            z: center[1] + (Math.random() - 0.5) * 1.4 * reach[1],
        }));
        const town = laps?.at === "town" ? spots.find(({ x, z }) => townAt(x, z) > IN_TOWN) : undefined;
        return { ...(town ?? spots[0]), age, seed };
    }

    /** For the shader: x, z, age and seed of each, one after the other. */
    of(id: EffectId) {
        return (this.laps.get(id) ?? []).flatMap(({ x, z, age, seed }) => [x, z, age, seed]);
    }
}
