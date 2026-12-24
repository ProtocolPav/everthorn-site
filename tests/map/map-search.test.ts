import { describe, expect, it } from "vitest";

import type { OnlineMember, PinOut, ProjectOut } from "@/api/nexuscore/model";
import { listPlaces, listPlayers, nearbyPlaces, readSpot, searchPlaces } from "@/components/features/map/lib/map-search";

const project = (project_id: number, name: string, extra: Partial<ProjectOut> = {}) =>
    ({ project_id, name, pin_id: null, dimension: "minecraft:overworld", coordinates: [project_id * 100, 64, 0], ...extra }) as ProjectOut;
const pin = (id: number, name: string, pin_type: string, extra: Partial<PinOut> = {}) =>
    ({ id, name, pin_type, dimension: "minecraft:overworld", coordinates: [id * 100, 64, 50], ...extra }) as PinOut;

const places = listPlaces(
    [project(1, "Spawn Village"), project(2, "Lime's Bits n' Bobs"), project(3, "Gunpowder Project", { pin_id: 7 }), project(4, "Old Spawn")],
    [pin(7, "Creeper Farm", "farm"), pin(8, "Statue of Cere", "relic"), pin(9, "Nether Hub", "relic", { dimension: "minecraft:nether" })],
);
const find = (query: string) => searchPlaces(query, places).map(({ name }) => name);

describe("listPlaces", () => {
    it("makes one place of a project and its pin, found by either name", () => {
        expect(places.filter(({ id }) => id === "pin:7" || id === "project:3")).toHaveLength(1);
        expect(find("gunpowder")).toEqual(["Creeper Farm"]);
        expect(find("creeper")).toEqual(["Creeper Farm"]);
    });

    it("knows which layer shows a place", () => {
        expect(places.find(({ name }) => name === "Nether Hub")?.layer).toBe("nether");
    });
});

describe("searchPlaces", () => {
    it("puts names that start with it first", () => {
        expect(find("spawn")).toEqual(["Spawn Village", "Old Spawn"]);
        expect(searchPlaces("spawn", listPlaces([project(1, "Spawn Market Office"), project(2, "Spawn Village")], []))[0].name).toBe("Spawn Village");
    });

    it("ignores capitals, accents, punctuation and spaces", () => {
        expect(find("LIMES bits")).toEqual(["Lime's Bits n' Bobs"]);
        expect(find("spawnvil")).toEqual(["Spawn Village"]);
        expect(find("cérè")).toEqual(["Statue of Cere"]);
    });

    it("forgives a typo, but needs every word", () => {
        expect(find("vilage")).toEqual(["Spawn Village"]);
        expect(find("statue village")).toEqual([]);
    });

    it("lists a kind by its name", () => {
        expect(find("farms")).toEqual(["Creeper Farm"]);
        expect(find("landmark")).toEqual(["Nether Hub", "Statue of Cere"]);
    });

    it("finds nothing for nothing", () => {
        expect(find("  ")).toEqual([]);
        expect(find("...")).toEqual([]);
    });

    it("finds players before places with the same name", () => {
        const online = listPlayers([{ thorny_id: 5, whitelist: "Spawn", dimension: "minecraft:the_end", location: [1, 2, 3] } as OnlineMember]);
        expect(searchPlaces("spawn", [...places, ...online])[0]).toMatchObject({ id: "player:5", layer: "the_end", x: 1, z: 3 });
    });
});

describe("readSpot", () => {
    it("reads two or three numbers", () => {
        expect(readSpot("1340 -1026", "nether")).toMatchObject({ x: 1340, z: -1026, layer: "nether" });
        expect(readSpot("1340, 80, 1026", "overworld")).toMatchObject({ x: 1340, z: 1026 });
    });

    it("leaves names alone", () => {
        for (const text of ["", "14", "Vault 14", "1 2 3 4", "1-2"]) expect(readSpot(text, "overworld")).toBeNull();
    });
});

describe("nearbyPlaces", () => {
    it("lists the closest on this layer", () => {
        expect(nearbyPlaces(places, [0, 0], "overworld", 2).map(({ name }) => name)).toEqual(["Spawn Village", "Lime's Bits n' Bobs"]);
    });
});
