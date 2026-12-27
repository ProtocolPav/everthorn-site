import { describe, expect, it } from "vitest";

import type { PinOut, ProjectOut, StatusEnum } from "@/api/nexuscore/model";
import { listPlaces, searchPlaces } from "@/components/features/map/lib/map-search.ts";
import { publicProjects } from "@/components/features/map/lib/public-projects.ts";

const project = (project_id: number, name: string, status: StatusEnum, pin_id: number | null = null) =>
    ({ project_id, name, status, pin_id, dimension: "minecraft:overworld", coordinates: [project_id * 100, 64, 0] }) as ProjectOut;
const farm = { id: 7, name: "Creeper Farm", pin_type: "farm", dimension: "minecraft:overworld", coordinates: [700, 64, 0] } as PinOut;

describe("publicProjects", () => {
    it("leaves out only the pending ones", () => {
        const projects = [
            project(1, "Ravenshold Keep", "pending"),
            project(2, "Lantern Road", "ongoing"),
            project(3, "Ember Forge", "completed"),
            project(4, "Old Spawn", "abandoned"),
        ];
        expect(publicProjects(projects).map(({ name }) => name)).toEqual(["Lantern Road", "Ember Forge", "Old Spawn"]);
    });

    it("keeps the pin a pending project is linked to, without the project's name", () => {
        const places = listPlaces(publicProjects([project(1, "Gunpowder Project", "pending", 7)]), [farm]);
        expect(places.map(({ id }) => id)).toEqual(["pin:7"]);
        expect(searchPlaces("gunpowder", places)).toEqual([]);
    });
});
