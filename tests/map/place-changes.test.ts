import { describe, expect, it } from "vitest";

import type { ProjectOut } from "@/api/nexuscore/model";
import { changePin, changeProject, changedFields, previousFields, saveAll } from "@/components/features/map/lib/place-changes";

const PROJECTS = [{ project_id: 7, pin_id: 3 }, { project_id: 8, pin_id: null }] as ProjectOut[];

describe("a pin that stands for a project", () => {
    it("moves together with it", () => {
        const changes = { coordinates: [1, 2, 3] };
        expect(changePin(3, changes, PROJECTS)).toEqual([
            { type: "pin", id: 3, changes },
            { type: "project", id: 7, changes },
        ]);
        expect(changeProject(PROJECTS[0], changes)).toEqual([
            { type: "project", id: 7, changes },
            { type: "pin", id: 3, changes },
        ]);
    });

    it("keeps its own name", () => {
        expect(changePin(3, { name: "New" }, PROJECTS)).toHaveLength(1);
        expect(changePin(3, { name: "New", dimension: "minecraft:nether" }, PROJECTS)[1].changes).toEqual({ dimension: "minecraft:nether" });
    });

    it("stays when the project gets another pin", () => {
        expect(changeProject(PROJECTS[0], { coordinates: [1, 2, 3], pin_id: null })).toHaveLength(1);
    });
});

describe("changed fields", () => {
    it("compares coordinates by value, and remembers the old ones", () => {
        const saved = { name: "A", coordinates: [1, 2, 3] };
        expect(changedFields(saved, { name: "B", coordinates: [1, 2, 3] })).toEqual({ name: "B" });
        expect(previousFields(saved, { name: "B" })).toEqual({ name: "A" });
    });
});

describe("saving several changes", () => {
    it("gives back what undoes them, last one first", async () => {
        expect(await saveAll(["a", "b"], async (change) => `-${change}`)).toEqual(["-b", "-a"]);
    });

    it("puts the first back when the second fails", async () => {
        const saved: string[] = [];
        const save = async (change: string) => {
            if (change === "b") throw new Error("no");
            saved.push(change);
            return `-${change}`;
        };
        await expect(saveAll(["a", "b"], save)).rejects.toThrow("no");
        expect(saved).toEqual(["a", "-a"]);
    });
});
