import { describe, expect, it } from "vitest";

import { discordThreadUrl, formatCoordinates, projectMapUrl, projectMilestone, projectStatusLabel, sortProjects } from "@/lib/projects.ts";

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

    it("rounds coordinates", () => {
        expect(formatCoordinates([1204.6, 64, -332.2])).toBe("1205, 64, -332");
    });
});

describe("projectMilestone", () => {
    const base = {
        started_on: "2025-03-02",
        completed_on: null,
        status_since: "2025-03-02T10:00:00Z",
    };

    it("uses when it was applied for while pending", () => {
        const milestone = projectMilestone({ ...base, status: "pending", status_since: "2026-12-18T09:00:00Z" });
        expect(milestone.kind).toBe("applied");
        expect(milestone.date.toISOString()).toBe("2026-12-18T09:00:00.000Z");
    });

    it("uses the completion date once completed", () => {
        const milestone = projectMilestone({ ...base, status: "completed", completed_on: "2026-06-05" });
        expect(milestone.kind).toBe("completed");
        expect(milestone.date.toISOString()).toBe("2026-06-05T00:00:00.000Z");
    });

    it("falls back to the start date for a completed project with no completion date", () => {
        expect(projectMilestone({ ...base, status: "completed" }).kind).toBe("started");
    });

    it("uses the start date while ongoing or available", () => {
        expect(projectMilestone({ ...base, status: "ongoing" })).toEqual({ kind: "started", date: new Date("2025-03-02") });
        expect(projectMilestone({ ...base, status: "abandoned" }).kind).toBe("started");
    });
});

describe("projectMapUrl", () => {
    it("opens the map on the project's x and z", () => {
        expect(projectMapUrl([1204.4, 64, -332.6])).toBe("/map?x=1204&z=-333&zoom=3");
    });
});

describe("discordThreadUrl", () => {
    it("keeps IDs too big for a JavaScript number exact", () => {
        // Parsed as JSON numbers they become 611008530077712400 and 1318260519453270000
        expect(discordThreadUrl("611008530077712395", "1318260519453270117")).toBe(
            "https://discord.com/channels/611008530077712395/1318260519453270117",
        );
    });
});
