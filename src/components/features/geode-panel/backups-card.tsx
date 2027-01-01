import { useMemo, useState } from "react";
import { ArrowCounterClockwiseIcon, CircleNotchIcon, CloudArrowUpIcon, DatabaseIcon, WarningIcon } from "@phosphor-icons/react";

import { useNow } from "@/hooks/use-now.ts";
import { Button } from "@/components/ui/button.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { ItemRow } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { useBackups } from "@/components/features/geode-panel/hooks/use-backups.ts";
import type { ServerActivity } from "@/components/features/geode-panel/hooks/use-server-activity.ts";
import { backupType, formatSize, newestFirst } from "@/components/features/geode-panel/lib/backups.ts";
import { formatMoment, parseGeodeTime } from "@/components/features/geode-panel/lib/geode-time.ts";
import { RestoreDialog } from "@/components/features/geode-panel/restore-dialog.tsx";
import type { Backup } from "@/components/features/geode-panel/types";

const FILTERS = [
    { value: "all", label: "All" },
    { value: "hourly", label: "Hourly" },
    { value: "daily", label: "Daily" },
    { value: "monthly", label: "Monthly" },
];

/** Every saved copy of the world, newest first, with the buttons to make one and to go back to one. */
export function BackupsCard({ server, className }: { server: ServerActivity; className?: string }) {
    const now = new Date(useNow());
    const { backups, isLoading, refetch, createBackup, isStarting, restoreBackup } = useBackups();
    const [filter, setFilter] = useState("all");
    const [selected, setSelected] = useState<Backup | null>(null);

    const sorted = useMemo(() => newestFirst(backups ?? []), [backups]);
    const shown = filter === "all" ? sorted : sorted.filter((backup) => backup.type === filter);
    const isBackingUp = isStarting || server.isBackingUp;

    return (
        <AdminCard data-slot="backups-card" className={className}>
            <AdminCardHeader
                title="Backups"
                description={backups ? `${backups.length} saved` : isLoading ? "Loading…" : "Couldn't load them"}
                action={
                    <Button variant="ghost" size="sm" disabled={isStarting || !server.isOnline} onClick={createBackup}>
                        {isBackingUp ? <CircleNotchIcon className="animate-spin" /> : <CloudArrowUpIcon />}
                        Back up now
                    </Button>
                }
            />

            <Tabs value={filter} onValueChange={setFilter}>
                <TabsList className="w-full">
                    {FILTERS.map(({ value, label }) => (
                        <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>

            {isLoading ? (
                <div className="flex flex-col gap-1.5">
                    {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
                </div>
            ) : !backups ? (
                <EmptyState
                    icon={<WarningIcon />}
                    title="Couldn't load the backups"
                    action={<Button variant="secondary" size="sm" onClick={() => refetch()}>Try again</Button>}
                />
            ) : shown.length === 0 ? (
                <EmptyState
                    icon={<DatabaseIcon />}
                    title={filter === "all" ? "No backups yet" : `No ${filter} backups`}
                    description="Geode makes one every hour while the server is online."
                />
            ) : (
                <ScrollArea className="min-h-0 lg:flex-1" viewportClassName="max-h-96 lg:max-h-none">
                    <div className="flex flex-col gap-1.5">
                        {shown.map((backup) => (
                            <BackupRow
                                key={backup.full_path}
                                backup={backup}
                                now={now}
                                canRestore={server.isOnline}
                                onRestore={() => setSelected(backup)}
                            />
                        ))}
                    </div>
                </ScrollArea>
            )}

            {selected && (
                <RestoreDialog
                    backup={selected}
                    onClose={() => setSelected(null)}
                    onRestore={() => {
                        restoreBackup(selected);
                        setSelected(null);
                    }}
                />
            )}
        </AdminCard>
    );
}

interface BackupRowProps {
    backup: Backup;
    now: Date;
    canRestore: boolean;
    onRestore: () => void;
}

function BackupRow({ backup, now, canRestore, onRestore }: BackupRowProps) {
    const type = backupType(backup.type);
    const moment = formatMoment(parseGeodeTime(backup.timestamp), now);

    return (
        <ItemRow
            title={moment}
            badge={<Tag tone={type.tone}>{type.label}</Tag>}
            meta={formatSize(backup.size_bytes)}
            value={
                <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Restore the backup from ${moment}`}
                    disabled={!canRestore}
                    onClick={onRestore}
                >
                    <ArrowCounterClockwiseIcon />
                    Restore
                </Button>
            }
        />
    );
}
