import type { UpdateResult, UpdateStatus } from "@/components/features/geode-panel/types";
import { formatMomentInline, parseGeodeTime } from "./geode-time.ts";

const COMPONENT_NAMES: Record<string, string> = {
    minecraft: "Minecraft server",
    endstone: "Endstone",
    amethyst: "Amethyst",
    decocraft: "DecoCraft",
};

export function componentName(key: string): string {
    return COMPONENT_NAMES[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

/** "A", "A and B" or "A, B and C". */
function joinNames(names: string[]): string {
    if (names.length < 2) return names.join("");
    return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

interface VersionChanges {
    /** What everything is, or was before the update that is running. */
    current: Record<string, string | null>;
    /** What can be installed, or is being installed. */
    next: Record<string, string>;
}

/**
 * While an update runs, the versions come from the update itself, because what Geode calls installed and available
 * changes on the way. An update that still waits for its turn hasn't said anything yet, and the result next to it is the
 * one before.
 */
export function versionChanges(status: UpdateStatus): VersionChanges {
    const result = status.last_result;
    if (status.in_progress && result?.outcome === "running" && Object.keys(result.target).length > 0) {
        return { current: result.previous, next: result.target };
    }
    return { current: status.installed, next: status.available ?? {} };
}

export interface ComponentRow {
    key: string;
    name: string;
    version: string | null;
    /** The version it can go to, or is going to. */
    next: string | null;
    pinned: boolean;
}

/** One row per installed part, in Geode's order: the server first, then the addons. */
export function componentRows(status: UpdateStatus): ComponentRow[] {
    const { current, next } = versionChanges(status);
    return [...new Set([...Object.keys(current), ...Object.keys(next)])].map((key) => ({
        key,
        name: componentName(key),
        version: current[key] ?? null,
        next: next[key] ?? null,
        pinned: key in status.pinned,
    }));
}

/** "2 updates" or "update", to put after "Install" or "Installing". Without a number when it isn't known yet. */
export function updatesLabel(count: number): string {
    if (count === 1) return "update";
    return count === 0 ? "updates" : `${count} updates`;
}

/** What would be installed: "Minecraft server 1.26.72.3 and Amethyst 2.24.0". */
export function describeUpdates(next: Record<string, string>): string {
    return joinNames(Object.entries(next).map(([key, version]) => `${componentName(key)} ${version}`));
}

/** What installing does, for the confirm dialog. `online` is null when the number of players isn't known. */
export function installConsequences(online: number | null, isRunning: boolean): string[] {
    const lines: string[] = [];
    if (isRunning && online === null) lines.push("Anyone online will be disconnected.");
    if (isRunning && online === 1) lines.push("1 player is online and will be disconnected.");
    if (isRunning && online !== null && online > 1) lines.push(`${online} players are online and will be disconnected.`);
    lines.push(
        "The world is backed up before anything changes.",
        isRunning ? "The server restarts." : "The server starts when it's done.",
        "If it doesn't start again, Geode puts the old versions back.",
    );
    return lines;
}

export interface OutcomeNote {
    tone: "green" | "amber" | "red";
    title: string;
    /** More about it, one line each: what went wrong, or what didn't load. */
    details: string[];
    /** Whether to offer the same update again. */
    canRetry: boolean;
}

/** What to say about the last update, one note each. Nothing while one runs: the last result can be an older one then. */
export function outcomeNotes(status: UpdateStatus, now: Date): OutcomeNote[] {
    const result = status.last_result;
    if (!result || status.in_progress) return [];
    const hasUpdates = Object.keys(status.available ?? {}).length > 0;
    const details = result.error ? [result.error] : [];

    switch (result.outcome) {
        case "updated":
            return updatedNotes(result, now);
        case "failed":
            return [{ tone: "red", title: "The last update failed", details, canRetry: hasUpdates }];
        case "rolled_back":
            if (!hasUpdates) return [];
            return [{ tone: "amber", title: "The last update didn't work, so it was undone", details, canRetry: true }];
        case "cancelled":
            if (!hasUpdates) return [];
            return [{ tone: "amber", title: "The last update was cancelled", details, canRetry: false }];
        default:
            return [];
    }
}

function updatedNotes(result: UpdateResult, now: Date): OutcomeNote[] {
    const names = joinNames(Object.keys(result.target).map(componentName));
    const when = formatMomentInline(parseGeodeTime(result.finished_at ?? result.started_at), now);
    const notes: OutcomeNote[] = [{ tone: "green", title: `Updated ${names} ${when}`, details: [], canRetry: false }];
    if (result.warnings.length > 0) {
        notes.push({ tone: "amber", title: "Something didn't load after the update", details: result.warnings, canRetry: false });
    }
    return notes;
}
