import { useState } from "react";
import {
    ArrowsClockwiseIcon,
    CircleNotchIcon,
    DotsThreeIcon,
    HardDrivesIcon,
    PlayIcon,
    StopCircleIcon,
    StopIcon,
} from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { useServerInfo } from "@/hooks/use-info.ts";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { IconTile } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { ForceKillDialog } from "@/components/features/geode-panel/force-kill-dialog.tsx";
import type { ServerActivity } from "@/components/features/geode-panel/hooks/use-server-activity.ts";

/** The server itself: whether it's up, its versions, and the buttons that start and stop it. */
export function ServerRow({ server, className }: { server: ServerActivity; className?: string }) {
    const { info, isLoading } = useServerInfo();

    return (
        <div
            data-slot="server-row"
            className={cn("flex min-w-0 flex-wrap items-center gap-3 rounded-lg bg-row p-3", className)}
        >
            <IconTile tone={server.isBusy ? "sky" : server.isOnline ? "green" : "grey"}>
                {server.isBusy ? <CircleNotchIcon className="animate-spin" /> : <HardDrivesIcon />}
            </IconTile>

            <div className="min-w-0 flex-1 basis-48">
                <div className="flex items-center gap-2">
                    <h2 className="text-sm leading-5 font-bold">Everthorn</h2>
                    <Tag tone={server.tone} dot role="status">{server.label}</Tag>
                </div>
                {isLoading ? (
                    <Skeleton className="mt-0.5 h-3.5 w-44" />
                ) : (
                    <p className="text-xs leading-4 text-muted-foreground">
                        Minecraft <span className="font-mono">{info?.minecraft_version ?? "—"}</span>
                        {" · "}
                        Geode <span className="font-mono">{info?.geode_version.replace(/^v/, "") ?? "—"}</span>
                    </p>
                )}
            </div>

            <div className="flex items-center gap-2">
                {server.showsStart ? (
                    <Button variant="secondary" size="sm" disabled={!server.isOffline} onClick={() => server.triggerAction("start")}>
                        <PlayIcon weight="fill" />
                        Start
                    </Button>
                ) : (
                    <>
                        <Button variant="secondary" size="sm" disabled={!server.isOnline} onClick={() => server.triggerAction("restart")}>
                            <ArrowsClockwiseIcon />
                            Restart
                        </Button>
                        <Button variant="secondary" size="sm" disabled={!server.isOnline} onClick={() => server.triggerAction("stop")}>
                            <StopIcon weight="fill" />
                            Stop
                        </Button>
                    </>
                )}
                <MoreActions onKill={() => server.triggerAction("kill")} />
            </div>
        </div>
    );
}

/** Always there, because a force kill is for when nothing else works. */
function MoreActions({ onKill }: { onKill: () => void }) {
    const [isKillOpen, setIsKillOpen] = useState(false);
    const [opened, setOpened] = useState(0);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="More actions">
                        <DotsThreeIcon weight="bold" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem
                        variant="destructive"
                        onClick={() => {
                            setOpened((count) => count + 1);
                            setIsKillOpen(true);
                        }}
                    >
                        <StopCircleIcon /> Force kill…
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* A new one each time, so its boxes are never ticked from before */}
            <ForceKillDialog key={opened} open={isKillOpen} onOpenChange={setIsKillOpen} onConfirm={onKill} />
        </>
    );
}
