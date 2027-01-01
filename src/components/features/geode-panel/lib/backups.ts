import type { Tone } from "@/components/admin/tone.ts";
import type { Backup } from "@/components/features/geode-panel/types";
import { parseGeodeTime } from "./geode-time.ts";

const TYPES: Record<string, { label: string; tone: Tone }> = {
    hourly: { label: "Hourly", tone: "sky" },
    daily: { label: "Daily", tone: "amber" },
    monthly: { label: "Monthly", tone: "violet" },
};

export function backupType(type: string): { label: string; tone: Tone } {
    return TYPES[type] ?? { label: type.charAt(0).toUpperCase() + type.slice(1), tone: "grey" };
}

/** "842 MB" or "1.2 GB". */
export function formatSize(bytes: number): string {
    const units = ["B", "KB", "MB", "GB", "TB"];
    let size = bytes;
    let unit = 0;
    while (Math.round(size) >= 1024 && unit < units.length - 1) {
        size /= 1024;
        unit++;
    }
    return `${unit > 2 ? size.toFixed(1) : Math.round(size)} ${units[unit]}`;
}

export function newestFirst(backups: Backup[]): Backup[] {
    return backups.slice().sort((a, b) => parseGeodeTime(b.timestamp).getTime() - parseGeodeTime(a.timestamp).getTime());
}
