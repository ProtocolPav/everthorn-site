import { createFileRoute } from "@tanstack/react-router";
import ServerOverview from "@/components/features/geode-panel/server-overview";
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
            <ServerOverview />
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