import { createFileRoute } from "@tanstack/react-router";

import { AdminCard } from "@/components/admin/card.tsx";
import { BackupsCard } from "@/components/features/geode-panel/backups-card.tsx";
import { LastBackupChip } from "@/components/features/geode-panel/chips/last-backup-chip.tsx";
import { PlayersChip } from "@/components/features/geode-panel/chips/players-chip.tsx";
import { UptimeChip } from "@/components/features/geode-panel/chips/uptime-chip.tsx";
import { ConsoleCard } from "@/components/features/geode-panel/console-card.tsx";
import { useServerActivity } from "@/components/features/geode-panel/hooks/use-server-activity.ts";
import { ServerRow } from "@/components/features/geode-panel/server-row.tsx";
import { UpdatesCard } from "@/components/features/geode-panel/updates-card.tsx";

export const Route = createFileRoute("/admin/geode")({
    component: GeodePanel,
    staticData: {
        pageTitle: "Geode panel",
    },
});

/**
 * On a large screen everything fits under the top bar (56px and its line), and only the console and the backups scroll.
 * On a phone the console comes last, because it's the longest.
 */
function GeodePanel() {
    const server = useServerActivity();

    return (
        <div className="flex flex-col gap-2 p-4 md:p-6 lg:h-[calc(100dvh-3.5rem-1px)] lg:min-h-200 xl:min-h-176">
            <AdminCard className="grid shrink-0 grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(29rem,2.4fr)_1fr_1fr_1fr]">
                <ServerRow server={server} className="col-span-2 lg:col-span-3 xl:col-span-1" />
                <PlayersChip />
                <UptimeChip />
                <LastBackupChip className="col-span-2 lg:col-span-1" />
            </AdminCard>

            <div className="grid min-h-0 gap-2 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[2fr_1fr]">
                <ConsoleCard className="h-120 max-lg:order-last lg:h-auto lg:min-h-0" />
                <div className="flex min-h-0 min-w-0 flex-col gap-2">
                    <UpdatesCard server={server} className="shrink-0" />
                    <BackupsCard server={server} className="min-h-0 lg:flex-1" />
                </div>
            </div>
        </div>
    );
}
