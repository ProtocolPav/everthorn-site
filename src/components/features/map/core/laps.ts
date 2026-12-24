import { dayOf } from "@/components/features/map/lib/days.ts";
import { timeOf } from "@/components/features/map/lib/daylight.ts";
import { effectOf, type EffectId } from "@/components/features/map/lib/effects.ts";
import { hash } from "@/components/features/map/lib/noise.ts";
import { PATHS } from "@/components/features/map/lib/paths.ts";

interface Lap {
    x: number;
    z: number;
    /** In seconds. Below 0 it hasn't started yet. */
    age: number;
    seed: number;
    /** Blocks per px when it started. */
    scale: number;
}

/** What can be seen: its middle, and how far it goes from there, in blocks. */
export interface Sight {
    center: readonly number[];
    reach: readonly number[];
    /** Blocks per px. */
    resolution: number;
    /** How brightly a town is lit at a spot, 0 to 1. */
    townAt: (x: number, z: number) => number;
    /** The size of the world: blocks from spawn to its border. */
    radius: number;
    /** The game's full time, and how much faster than usual it runs. 0 when it stands still. */
    ticks: number;
    pace: number;
}

/** From here on a spot is in a town. */
const IN_TOWN = 0.35;
const TICKS_PER_SECOND = 20;
/** One that crosses the world may be this many seconds off the game's time before it's put right. */
const DRIFT_SECONDS = 2;

/** Flocks, fireworks and all others that come again and again, and where they are in the world. */
export class LapCounter {
    private readonly laps = new Map<EffectId, Lap[]>();

    advance(ids: readonly EffectId[], seconds: number, sight: Sight) {
        for (const id of this.laps.keys()) if (!ids.includes(id)) this.laps.delete(id);
        for (const id of ids) {
            const { laps } = effectOf(id);
            if (!laps) continue;
            if (laps.at === "path") {
                this.laps.set(id, [this.onPath(id, seconds, sight)]);
                continue;
            }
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

    /** Everybody sees it in the same place, because the game's time says how far it is. */
    private onPath(id: EffectId, seconds: number, { ticks, pace, radius, resolution }: Sight): Lap {
        const { laps, during } = effectOf(id);
        const long = laps!.seconds;
        const byTheClock = timeOf(ticks - (during?.[0] ?? 0)) / TICKS_PER_SECOND;
        const last = this.laps.get(id)?.[0];
        let age = last ? last.age + seconds * Math.max(1, pace) : byTheClock % long;
        if (pace > 0 && Math.abs(age - byTheClock) > DRIFT_SECONDS * Math.max(1, pace)) age = byTheClock;
        // While the time stands still, it starts over. Otherwise it's gone until the next day
        if (age >= long && pace === 0) age = 0;
        const seed = hash(dayOf(ticks) % 9973, 31);
        return { ...PATHS[id as keyof typeof PATHS](Math.min(age, long), seed, radius), age: age < long ? age : -1, seed, scale: resolution };
    }

    private start(id: EffectId, { center, reach, townAt, resolution: scale }: Sight, age: number): Lap {
        const { laps } = effectOf(id);
        const seed = Math.random();
        if (laps?.at === "middle") return { x: center[0], z: center[1], age, seed, scale };
        const spots = Array.from({ length: 40 }, () => ({
            x: center[0] + (Math.random() - 0.5) * 1.5 * reach[0],
            z: center[1] + (Math.random() - 0.5) * 1.4 * reach[1],
        }));
        const town = laps?.at === "town" ? spots.find(({ x, z }) => townAt(x, z) > IN_TOWN) : undefined;
        return { ...(town ?? spots[0]), age, seed, scale };
    }

    /** Whether an effect moves fast right now. */
    isFast(id: EffectId) {
        const { isFast = false, fastFor } = effectOf(id);
        if (!isFast || !fastFor) return isFast;
        // One that waits is about to begin
        return (this.laps.get(id) ?? []).some(({ age }) => age > -0.1 && age < fastFor);
    }

    /** For the shader: x, z, age and seed of each, one after the other. With `keepsSize`, each has its scale after that. */
    of(id: EffectId) {
        const keepsSize = effectOf(id).laps?.keepsSize;
        return (this.laps.get(id) ?? []).flatMap(({ x, z, age, seed, scale }) => (keepsSize ? [x, z, age, seed, scale, 0, 0, 0] : [x, z, age, seed]));
    }
}
