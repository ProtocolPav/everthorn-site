/** How an update went. Geode can add more, so check for the ones you handle. */
export type UpdateOutcome = "running" | "up_to_date" | "updated" | "rolled_back" | "failed" | "cancelled";

export interface UpdateResult {
    started_at: string;
    finished_at: string | null;
    outcome: UpdateOutcome;
    /** Every version from before the update. */
    previous: Record<string, string | null>;
    /** Only what the update changes. Empty until Geode has checked what there is. */
    target: Record<string, string>;
    backup: string | null;
    error: string | null;
    /** Addons that didn't load afterwards, e.g. "decocraft: pack not found". */
    warnings: string[];
}

export interface UpdateStatus {
    runtime: string;
    /** By name. No version means it isn't installed yet. */
    installed: Record<string, string | null>;
    available: Record<string, string> | null;
    pinned: Record<string, string>;
    in_progress: boolean;
    /** The newest update that ran, or is running. Forgotten when Geode restarts. */
    last_result: UpdateResult | null;
}

export interface Backup {
    full_path: string;
    name: string;
    type: "hourly" | "daily" | "monthly" | string;
    timestamp: string;
    size_bytes: number;
}
