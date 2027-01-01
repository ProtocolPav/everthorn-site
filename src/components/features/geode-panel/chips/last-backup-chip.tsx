import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";

import { useNow } from "@/hooks/use-now.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { StatChip } from "@/components/admin/stat-chip.tsx";
import { useBackups } from "@/components/features/geode-panel/hooks/use-backups.ts";
import { backupType, formatSize, newestFirst } from "@/components/features/geode-panel/lib/backups.ts";
import { formatAgo, parseGeodeTime } from "@/components/features/geode-panel/lib/geode-time.ts";

/** How old the newest backup is, which is how much would be lost if the world broke now. */
export function LastBackupChip({ className }: { className?: string }) {
    const now = useNow(30_000);
    const { backups, isLoading } = useBackups();
    const last = backups && newestFirst(backups)[0];

    return (
        <StatChip
            tone="violet"
            label="Last backup"
            value={
                isLoading ? (
                    <Skeleton className="h-6 w-20" />
                ) : last ? (
                    // Backups can be newer than the clock here, which only moves twice a minute
                    formatAgo(parseGeodeTime(last.timestamp), new Date(now))
                ) : (
                    backups ? "None" : "—"
                )
            }
            subtext={last ? `${backupType(last.type).label} · ${formatSize(last.size_bytes)}` : backups ? "Nothing saved yet" : "Not known"}
            icon={<ClockCounterClockwiseIcon />}
            className={className}
        />
    );
}
