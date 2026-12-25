import { describe, expect, it } from "vitest";

import type { PageOut, ProjectOut, StatusEnum } from "@/api/nexuscore/model";
import { alsoLeads, characterLine, projectProgress, timeBetween } from "@/components/features/wiki/lib/project-facts.ts";

const now = new Date("2026-12-25T12:00:00");
const dates = (status: StatusEnum, started_on: string | null, status_since: string, completed_on: string | null = null) => ({ status, started_on, status_since, completed_on });

describe("timeBetween", () => {
    it("says years and months, and days only for the first month", () => {
        expect(timeBetween(new Date("2023-04-18T00:00:00"), now)).toBe("3 years, 8 months");
        expect(timeBetween(new Date("2026-10-20T00:00:00"), now)).toBe("2 months");
        expect(timeBetween(new Date("2026-12-08T00:00:00"), now)).toBe("17 days");
        expect(timeBetween(new Date("2026-12-25T09:00:00"), now)).toBe("a day");
    });

    it("has no answer when it ends before it starts", () => {
        expect(timeBetween(now, new Date("2020-01-01T00:00:00"))).toBeNull();
    });
});

describe("projectProgress", () => {
    it("is still going on while it's being built", () => {
        const progress = projectProgress(dates("ongoing", "2023-04-18T00:00:00", "2023-04-18T00:00:00"), now);
        expect(progress).toMatchObject({ title: "Building for 3 years, 8 months", end: null });
    });

    it("says how long a finished one took, if both dates are known", () => {
        expect(projectProgress(dates("completed", "2025-12-19T00:00:00", "2026-01-05T00:00:00", "2026-01-05T00:00:00"), now)).toMatchObject({ title: "Built in 17 days", end: { label: "Completed" } });
        expect(projectProgress(dates("completed", "2022-09-01T00:00:00", "2024-01-05T00:00:00"), now)).toMatchObject({ title: "It's finished" });
        expect(projectProgress(dates("completed", "2022-09-01T00:00:00", "2024-01-05T00:00:00"), now).end).toBeUndefined();
    });

    it("offers an available one to anyone", () => {
        expect(projectProgress(dates("abandoned", "2024-04-27T00:00:00", "2025-07-13T00:00:00"), now)).toMatchObject({ title: "Anyone can take the lead", end: { label: "Stopped" } });
    });
});

describe("characterLine", () => {
    it("leaves out what nobody filled in", () => {
        expect(characterLine({ character_name: "Throden Goldkin", character_role: "Banished King" })).toBe("Throden Goldkin, Banished King");
        expect(characterLine({ character_name: "Neptune", character_role: "Adventurer" })).toBe("Neptune");
        expect(characterLine({ character_name: "My Character", character_role: "Adventurer" })).toBeNull();
        expect(characterLine({ character_name: " ", character_role: "King" })).toBeNull();
        expect(characterLine(null)).toBeNull();
    });
});

describe("alsoLeads", () => {
    const page = (slug: string, lead: number, status: StatusEnum, started_on: string) =>
        ({ slug, project: { ...dates(status, started_on, started_on), owner: { thorny_id: lead } } as ProjectOut }) as PageOut;

    it("gives the lead's other projects, the ones being built first, then the newest", () => {
        const keep = page("keep", 1, "ongoing", "2023-01-01");
        const pages = [keep, page("done", 1, "completed", "2026-01-01"), page("old", 1, "ongoing", "2021-01-01"), page("new", 1, "ongoing", "2025-01-01"), page("given-up", 1, "abandoned", "2025-01-01"), page("other", 2, "ongoing", "2025-01-01")];
        expect(alsoLeads(keep, pages).map(({ slug }) => slug)).toEqual(["new", "old", "done"]);
    });
});
