import { describe, expect, it } from "vitest";

import type { UpdateResult, UpdateStatus } from "@/components/features/geode-panel/types";
import {
    componentName,
    componentRows,
    describeUpdates,
    installConsequences,
    outcomeNotes,
    updatesLabel,
} from "@/components/features/geode-panel/lib/updates.ts";

const NOW = new Date(2026, 11, 31, 15, 0);

/** Two of the three parts have an update. */
function status(changes: Partial<UpdateStatus> = {}): UpdateStatus {
    return {
        runtime: "bds",
        installed: { minecraft: "1.26.71.1", amethyst: "2.23.1", decocraft: "3.1.0" },
        available: { minecraft: "1.26.72.3", amethyst: "2.24.0" },
        pinned: {},
        in_progress: false,
        last_result: null,
        ...changes,
    };
}

function result(changes: Partial<UpdateResult> = {}): UpdateResult {
    return {
        started_at: new Date(2026, 11, 30, 10, 30).toISOString(),
        finished_at: new Date(2026, 11, 30, 10, 35).toISOString(),
        outcome: "updated",
        previous: {},
        target: { decocraft: "3.1.0" },
        backup: null,
        error: null,
        warnings: [],
        ...changes,
    };
}

describe("names", () => {
    it("knows the parts Everthorn uses, and capitalises the rest", () => {
        expect(["minecraft", "endstone", "amethyst", "decocraft", "endweave"].map(componentName)).toEqual([
            "Minecraft server",
            "Endstone",
            "Amethyst",
            "DecoCraft",
            "Endweave",
        ]);
    });

    it("counts updates", () => {
        expect([0, 1, 2].map(updatesLabel)).toEqual(["updates", "update", "2 updates"]);
    });

    it("lists what would be installed", () => {
        expect(describeUpdates({ minecraft: "1.26.72.3" })).toBe("Minecraft server 1.26.72.3");
        expect(describeUpdates({ minecraft: "1.26.72.3", amethyst: "2.24.0" })).toBe("Minecraft server 1.26.72.3 and Amethyst 2.24.0");
        expect(describeUpdates({ minecraft: "2", amethyst: "3", decocraft: "4" })).toBe("Minecraft server 2, Amethyst 3 and DecoCraft 4");
    });
});

describe("componentRows", () => {
    it("puts the new version next to the installed one", () => {
        expect(componentRows(status())).toEqual([
            { key: "minecraft", name: "Minecraft server", version: "1.26.71.1", next: "1.26.72.3", pinned: false },
            { key: "amethyst", name: "Amethyst", version: "2.23.1", next: "2.24.0", pinned: false },
            { key: "decocraft", name: "DecoCraft", version: "3.1.0", next: null, pinned: false },
        ]);
    });

    it("works with nothing to install, pins and parts that aren't installed yet", () => {
        const rows = componentRows(status({ available: null, installed: { endstone: "0.11.17", amethyst: null }, pinned: { endstone: "0.11.17" } }));
        expect(rows.map(({ version, next, pinned }) => [version, next, pinned])).toEqual([
            ["0.11.17", null, true],
            [null, null, false],
        ]);
    });

    it("keeps showing what is being installed when Geode no longer calls it available", () => {
        const rows = componentRows(
            status({
                installed: { minecraft: "1.26.72.3", amethyst: "2.23.1" },
                available: { amethyst: "2.24.0" },
                in_progress: true,
                last_result: result({
                    outcome: "running",
                    previous: { minecraft: "1.26.71.1", amethyst: "2.23.1" },
                    target: { minecraft: "1.26.72.3", amethyst: "2.24.0" },
                }),
            }),
        );
        expect(rows.map(({ version, next }) => [version, next])).toEqual([
            ["1.26.71.1", "1.26.72.3"],
            ["2.23.1", "2.24.0"],
        ]);
    });

    it("uses what is available while a new update hasn't said what it installs", () => {
        const fresh = status({ in_progress: true, last_result: result({ outcome: "running", target: {} }) });
        const queued = status({ in_progress: true, last_result: result({ target: { decocraft: "3.1.0" } }) });
        for (const waiting of [fresh, queued]) {
            expect(componentRows(waiting).map((row) => row.next)).toEqual(["1.26.72.3", "2.24.0", null]);
        }
    });
});

describe("installConsequences", () => {
    it("says how many players it disconnects", () => {
        expect(installConsequences(4, true)[0]).toBe("4 players are online and will be disconnected.");
        expect(installConsequences(1, true)[0]).toBe("1 player is online and will be disconnected.");
    });

    it("leaves the players out when nobody is online", () => {
        expect(installConsequences(0, true)[0]).toBe("The world is backed up before anything changes.");
    });

    it("warns about anyone when it doesn't know", () => {
        expect(installConsequences(null, true)[0]).toBe("Anyone online will be disconnected.");
    });

    it("doesn't talk about a restart when the server is off", () => {
        expect(installConsequences(null, false)).toEqual([
            "The world is backed up before anything changes.",
            "The server starts when it's done.",
            "If it doesn't start again, Geode puts the old versions back.",
        ]);
    });
});

describe("outcomeNotes", () => {
    const notes = (last: Partial<UpdateResult>, changes: Partial<UpdateStatus> = {}) =>
        outcomeNotes(status({ ...changes, last_result: result(last) }), NOW);

    it("says what was updated and when", () => {
        expect(notes({}, { available: null })).toEqual([
            { tone: "green", title: "Updated DecoCraft yesterday at 10:35", details: [], canRetry: false },
        ]);
    });

    it("adds what didn't load", () => {
        const [, warning] = notes({ warnings: ["decocraft: pack not found"] });
        expect(warning).toMatchObject({ tone: "amber", details: ["decocraft: pack not found"] });
    });

    it("offers an update that was undone again", () => {
        expect(notes({ outcome: "rolled_back", error: "The server did not start after the update" })).toEqual([
            {
                tone: "amber",
                title: "The last update didn't work, so it was undone",
                details: ["The server did not start after the update"],
                canRetry: true,
            },
        ]);
    });

    it("drops an undone or cancelled update once there's nothing left to install", () => {
        expect(notes({ outcome: "rolled_back" }, { available: null })).toEqual([]);
        expect(notes({ outcome: "cancelled" }, { available: {} })).toEqual([]);
        expect(notes({ outcome: "cancelled" })).toMatchObject([{ tone: "amber" }]);
    });

    it("always shows one that failed", () => {
        expect(notes({ outcome: "failed", error: "No disk space" }, { available: null })).toMatchObject([
            { tone: "red", details: ["No disk space"], canRetry: false },
        ]);
    });

    it("says nothing when there was nothing to install, or while an update runs", () => {
        expect(notes({ outcome: "up_to_date" })).toEqual([]);
        expect(notes({ outcome: "failed" }, { in_progress: true })).toEqual([]);
        expect(outcomeNotes(status(), NOW)).toEqual([]);
    });
});
