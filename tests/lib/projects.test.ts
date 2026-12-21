import { describe, expect, it } from "vitest";

import { dimensionLabel, formatCoordinates, projectStatusLabel, sortProjects } from "@/lib/projects.ts";

const project = (name: string, started_on: string | null, status_since: string) => ({ name, started_on, status_since });

describe("sortProjects", () => {
    const list = [
        project("Ember Forge", "2023-01-10T00:00:00Z", "2023-01-10T00:00:00Z"),
        // An application: no start date yet, so its status change counts.
        project("Ravenshold Keep", null, "2026-12-18T00:00:00Z"),
        project("Lantern Road", "2025-06-01T00:00:00Z", "2025-06-01T00:00:00Z"),
    ];

    it("puts the newest first, applications included", () => {
        expect(sortProjects(list, "newest").map((p) => p.name)).toEqual(["Ravenshold Keep", "Lantern Road", "Ember Forge"]);
    });

    it("puts the oldest first", () => {
        expect(sortProjects(list, "oldest").map((p) => p.name)).toEqual(["Ember Forge", "Lantern Road", "Ravenshold Keep"]);
    });

    it("sorts by name", () => {
        expect(sortProjects(list, "name").map((p) => p.name)).toEqual(["Ember Forge", "Lantern Road", "Ravenshold Keep"]);
    });

    it("does not change the list it was given", () => {
        sortProjects(list, "name");
        expect(list[0].name).toBe("Ember Forge");
        expect(list[1].name).toBe("Ravenshold Keep");
    });
});

describe("labels", () => {
    it("calls abandoned projects Available", () => {
        expect(projectStatusLabel("abandoned")).toBe("Available");
        expect(projectStatusLabel("pending")).toBe("Pending");
    });

    it("names dimensions", () => {
        expect(dimensionLabel("minecraft:the_end")).toBe("The End");
        expect(dimensionLabel("minecraft:deep_dark")).toBe("deep_dark");
    });

    it("rounds coordinates", () => {
        expect(formatCoordinates([1204.6, 64, -332.2])).toBe("1205, 64, -332");
    });
});
