import { createFileRoute } from "@tanstack/react-router";
import { AdminCard } from "@/components/admin/card.tsx";
import { LastBackupChip } from "@/components/features/geode-panel/chips/last-backup-chip.tsx";
import { PlayersChip } from "@/components/features/geode-panel/chips/players-chip.tsx";
import { UptimeChip } from "@/components/features/geode-panel/chips/uptime-chip.tsx";
import { ServerRow } from "@/components/features/geode-panel/server-row.tsx";
import LogViewerCard from "@/components/features/geode-panel/log-viewer";
import { BackupsCard } from "@/components/features/geode-panel/backups-card.tsx";
import { useServerActivity } from "@/components/features/geode-panel/hooks/use-server-activity.ts";
import { UpdatesCard } from "@/components/features/geode-panel/updates-card.tsx";

export const Route = createFileRoute("/admin/geode")({
    component: ControlPanelDashboard,
    staticData: {
        pageTitle: "Geode Control Panel"
    },
});

function ControlPanelDashboard() {
    const server = useServerActivity();

    return (
        <div className="grid grid-rows-[auto_1fr] gap-3 h-full p-4 overflow-hidden">
            <AdminCard className="grid shrink-0 grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(29rem,2.4fr)_1fr_1fr_1fr]">
                <ServerRow server={server} className="col-span-2 lg:col-span-3 xl:col-span-1" />
                <PlayersChip />
                <UptimeChip />
                <LastBackupChip className="col-span-2 lg:col-span-1" />
            </AdminCard>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 min-h-0">
                <div className="lg:col-span-2 min-h-0">
                    <LogViewerCard />
                </div>
                <div className="flex min-h-0 min-w-0 flex-col gap-2">
                    <UpdatesCard server={server} className="shrink-0" />
                    <BackupsCard server={server} className="min-h-0 lg:flex-1" />
                </div>
            </div>
        </div>
    );
}