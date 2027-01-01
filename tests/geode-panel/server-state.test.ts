import { describe, expect, it } from "vitest";

import { serverState, type ServerSituation } from "@/components/features/geode-panel/lib/server-state.ts";

function state(changes: Partial<ServerSituation> = {}) {
    return serverState({
        status: "started",
        isUnreachable: false,
        isUpdating: false,
        isRestoring: false,
        pendingAction: null,
        ...changes,
    });
}

describe("serverState", () => {
    it("is online or offline when nothing is going on", () => {
        expect(state()).toMatchObject({ label: "Online", tone: "green", isBusy: false, isOnline: true, showsStart: false });
        expect(state({ status: "stopped" })).toMatchObject({ label: "Offline", tone: "grey", isBusy: false, isOffline: true, showsStart: true });
    });

    it.each([
        ["starting", "Starting"],
        ["stopping", "Stopping"],
        ["backup", "Backing up"],
        ["map_update", "Updating the map"],
        ["something_new", "Something new"],
    ])("is busy while Geode says %s", (status, label) => {
        expect(state({ status })).toMatchObject({ label, tone: "sky", isBusy: true, isOnline: false });
    });

    it("sees a backup in what a newer Geode is working on", () => {
        expect(state({ running: ["backup"] })).toMatchObject({ label: "Backing up", isBackingUp: true });
        expect(state({ running: [] })).toMatchObject({ label: "Online", isBackingUp: false });
    });

    it("stays on the update while the server goes down for it", () => {
        expect(state({ status: "stopped", isUpdating: true })).toMatchObject({ label: "Updating", isBusy: true, isOffline: false, showsStart: false });
        expect(state({ status: "backup", isUpdating: true }).label).toBe("Updating");
    });

    it("keeps the right buttons while an action runs", () => {
        expect(state({ status: "stopped", pendingAction: "start" })).toMatchObject({ label: "Starting", showsStart: true });
        expect(state({ status: "stopped", pendingAction: "restart" })).toMatchObject({ label: "Restarting", showsStart: false });
    });

    it("doesn't call the server online or offline when Geode can't be reached", () => {
        expect(state({ isUnreachable: true })).toMatchObject({ label: "Not reachable", tone: "amber", isOnline: false });
        expect(state({ status: undefined })).toMatchObject({ label: "Loading", isOnline: false, isOffline: false });
    });
});
