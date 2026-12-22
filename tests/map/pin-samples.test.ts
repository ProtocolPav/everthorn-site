import { describe, expect, it } from "vitest";

import type { PinOut } from "@/api/nexuscore/model";
import { nearestSamples } from "@/components/features/map/lib/pin-samples";

const place = (name: string, pin_type: string, x: number, z: number, dimension = "minecraft:overworld") =>
    ({ name, pin_type, coordinates: [x, 64, z], dimension }) as PinOut;

const samples = (places: PinOut[], layer = "overworld") =>
    nearestSamples({ projects: [], players: [], places }, [0, 0], layer);

describe("nearestSamples", () => {
    it("picks the closest place of each kind", () => {
        const found = samples([place("Far", "farm", 900, 0), place("Near", "farm", 10, 20), place("Well", "relic", 5, 5)]);
        expect(found.farms).toEqual({ name: "Near", center: [10, 20], layer: "overworld" });
        expect(found.relics?.name).toBe("Well");
        expect(found.shops).toBeUndefined();
    });

    it("prefers the layer being viewed, and looks elsewhere only when it has none", () => {
        const places = [place("Up", "shop", 1, 1), place("Down", "shop", 500, 0, "minecraft:nether")];
        expect(samples(places, "nether").shops?.name).toBe("Down");
        expect(samples(places, "the_end").shops?.name).toBe("Up");
    });
});
