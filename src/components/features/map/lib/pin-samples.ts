import type { OnlineMember, PinOut, ProjectOut } from "@/api/nexuscore/model";

/** A real place (or player) that stands for its kind of pin. */
export interface PinSample {
    name: string;
    /** Minecraft `[x, z]`. */
    center: number[];
    layer: string;
}

interface SampleSources {
    projects: ProjectOut[];
    players: OnlineMember[];
    places: PinOut[];
}

const layerOf = (dimension: string) => dimension.replace("minecraft:", "");

function sampleOf(name: string, dimension: string, [x, , z]: number[]): PinSample {
    return { name, center: [x, z], layer: layerOf(dimension) };
}

/** The sample closest to `center`, preferring ones on the layer being viewed. */
function nearest(samples: PinSample[], [x, z]: number[], layer: string): PinSample | undefined {
    const distance = (sample: PinSample) => Math.hypot(sample.center[0] - x, sample.center[1] - z);
    const onLayer = samples.filter((sample) => sample.layer === layer);
    return (onLayer.length > 0 ? onLayer : samples).reduce<PinSample | undefined>(
        (best, sample) => (!best || distance(sample) < distance(best) ? sample : best),
        undefined,
    );
}

/** For each kind of pin, the real one nearest to where the map is looking. Kinds with none are left out. */
export function nearestSamples({ projects, players, places }: SampleSources, center: number[], layer: string) {
    const placesOf = (matches: (type: string) => boolean) =>
        places.filter((pin) => matches(pin.pin_type)).map((pin) => sampleOf(pin.name, pin.dimension, pin.coordinates));

    const byKind: Record<string, PinSample[]> = {
        projects: projects
            .filter((project) => !project.pin_id)
            .map((project) => sampleOf(project.name, project.dimension, project.coordinates)),
        players: players.map((player) =>
            sampleOf(player.whitelist, player.dimension, player.location),
        ),
        relics: placesOf((type) => type !== "farm" && type !== "shop"),
        farms: placesOf((type) => type === "farm"),
        shops: placesOf((type) => type === "shop"),
    };

    return Object.fromEntries(
        Object.entries(byKind).map(([kind, samples]) => [kind, nearest(samples, center, layer)]),
    ) as Record<string, PinSample | undefined>;
}
