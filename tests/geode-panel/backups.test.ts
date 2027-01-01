import { describe, expect, it } from "vitest";

import { backupType, formatSize, newestFirst } from "@/components/features/geode-panel/lib/backups.ts";

describe("backups", () => {
    it("writes sizes without needless decimals", () => {
        expect([512, 842 * 1024 ** 2, 1.25 * 1024 ** 3, 1024 ** 2 - 1].map(formatSize)).toEqual(["512 B", "842 MB", "1.3 GB", "1 MB"]);
    });

    it("has a name and colour for every type", () => {
        expect(backupType("hourly")).toEqual({ label: "Hourly", tone: "sky" });
        expect(backupType("manual")).toEqual({ label: "Manual", tone: "grey" });
    });

    it("puts the newest first without changing the list", () => {
        const list = ["2026-12-30 10:00:00", "2026-12-31 10:00:00", "2026-12-29 10:00:00"].map((timestamp) => ({
            full_path: timestamp,
            name: timestamp,
            type: "hourly",
            timestamp,
            size_bytes: 1,
        }));
        expect(newestFirst(list).map((backup) => backup.timestamp.slice(8, 10))).toEqual(["31", "30", "29"]);
        expect(list[0].timestamp).toBe("2026-12-30 10:00:00");
    });
});
