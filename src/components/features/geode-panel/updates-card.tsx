import { useState } from "react";
import {
    ArrowsClockwiseIcon,
    CheckCircleIcon,
    CircleNotchIcon,
    CubeIcon,
    DownloadSimpleIcon,
    PuzzlePieceIcon,
    WarningIcon,
    XCircleIcon,
} from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { useGetOnlineMembersV1GuildsMeOnlineGet } from "@/api/nexuscore/guilds/guilds.ts";
import { useNow } from "@/hooks/use-now.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { IconTile, ItemRow } from "@/components/admin/item-row.tsx";
import { StatusNote } from "@/components/admin/status-note.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import type { ServerActivity } from "@/components/features/geode-panel/hooks/use-server-activity.ts";
import { useUpdates } from "@/components/features/geode-panel/hooks/use-updates.ts";
import { formatChecked } from "@/components/features/geode-panel/lib/geode-time.ts";
import {
    componentRows,
    describeUpdates,
    installConsequences,
    outcomeNotes,
    updatesLabel,
    versionChanges,
    type ComponentRow,
    type OutcomeNote,
} from "@/components/features/geode-panel/lib/updates.ts";

/** What is installed, what has a newer version, and one button that installs all of it. */
export function UpdatesCard({ server, className }: { server: ServerActivity; className?: string }) {
    const now = useNow(30_000);
    const { updates, isChecking, isError, checkedAt, check, install, isStarting } = useUpdates();
    const online = useGetOnlineMembersV1GuildsMeOnlineGet();
    const [isConfirming, setIsConfirming] = useState(false);

    const isUpdating = updates?.in_progress ?? false;
    const next = updates ? versionChanges(updates).next : {};
    const count = Object.keys(next).length;
    // After a failed check it isn't known what Geode would install
    const isOffered = count > 0 && !isUpdating && !isError;
    const canInstall = isOffered && !isStarting && (server.isOnline || server.isOffline);

    function askToInstall() {
        // The number of players in the dialog should be from now
        online.refetch();
        setIsConfirming(true);
    }

    return (
        <AdminCard data-slot="updates-card" className={className}>
            <AdminCardHeader
                title="Updates"
                description={checkedAt > 0 ? formatChecked(checkedAt, now) : isError ? "Not checked yet" : "Checking…"}
                action={
                    <Button variant="ghost" size="sm" disabled={isChecking || isUpdating} onClick={() => check()}>
                        <ArrowsClockwiseIcon className={cn(isChecking && !isUpdating && "animate-spin")} />
                        Check now
                    </Button>
                }
            />

            {updates ? (
                <div className="flex flex-col gap-1.5">
                    {componentRows(updates).map((row) => (
                        <UpdateRow key={row.key} row={row} isUpdating={isUpdating} isChecked={!isError} />
                    ))}
                </div>
            ) : (
                !isError && <Skeleton className="h-44 rounded-xl" />
            )}

            {isUpdating && (
                <StatusNote
                    role="status"
                    tone="sky"
                    icon={<CircleNotchIcon className="animate-spin" />}
                    title={`Installing ${updatesLabel(count)}`}
                >
                    The world is backed up first, then the server restarts.
                </StatusNote>
            )}

            {isError && !isUpdating && (
                <StatusNote
                    role="status"
                    tone="amber"
                    icon={<WarningIcon />}
                    title="Couldn't check for updates"
                    action={
                        <Button variant="secondary" size="xs" disabled={isChecking} onClick={() => check()}>
                            Try again
                        </Button>
                    }
                />
            )}

            {updates &&
                outcomeNotes(updates, new Date(now)).map((note) => (
                    <LastUpdate
                        key={note.title}
                        note={note}
                        action={
                            note.canRetry && isOffered ? (
                                <Button variant="secondary" size="xs" disabled={!canInstall} onClick={askToInstall}>
                                    Try again
                                </Button>
                            ) : undefined
                        }
                    />
                ))}

            {isOffered && (
                <Button className="w-full" disabled={!canInstall} onClick={askToInstall}>
                    <DownloadSimpleIcon />
                    Install {updatesLabel(count)}
                </Button>
            )}

            <ConfirmDialog
                open={isConfirming && canInstall}
                onOpenChange={setIsConfirming}
                icon={<DownloadSimpleIcon />}
                title={count === 1 ? "Install this update?" : `Install ${updatesLabel(count)}?`}
                description={describeUpdates(next)}
                consequences={installConsequences(online.isError ? null : (online.data?.length ?? null), server.isOnline)}
                confirmLabel={count === 1 ? "Install update" : "Install updates"}
                onConfirm={install}
            />
        </AdminCard>
    );
}

function UpdateRow({ row, isUpdating, isChecked }: { row: ComponentRow; isUpdating: boolean; isChecked: boolean }) {
    return (
        <ItemRow
            live={row.next !== null}
            leading={
                <IconTile tone={row.next ? "sky" : "grey"}>
                    {row.key === "minecraft" ? <CubeIcon /> : <PuzzlePieceIcon />}
                </IconTile>
            }
            title={row.name}
            badge={row.pinned && <Tag>Pinned</Tag>}
            meta={
                row.version || row.next ? (
                    <span className="font-mono">
                        {[row.version, row.next].filter(Boolean).join(" → ")}
                    </span>
                ) : (
                    "Not installed yet"
                )
            }
            value={
                row.next ? (
                    <Tag tone="sky">{isUpdating ? "Installing" : "Update"}</Tag>
                ) : isChecked && !isUpdating && row.version && !row.pinned ? (
                    <span className="text-xs text-muted-foreground">Up to date</span>
                ) : undefined
            }
        />
    );
}

/** One line when it worked, a note with the reason when it didn't. */
function LastUpdate({ note, action }: { note: OutcomeNote; action?: React.ReactNode }) {
    if (note.tone === "green") {
        return (
            <p className="flex items-start gap-1.5 px-1 text-xs leading-4 text-muted-foreground">
                <CheckCircleIcon className="size-4 shrink-0 text-green-500" />
                {note.title}
            </p>
        );
    }

    return (
        <StatusNote tone={note.tone} icon={note.tone === "red" ? <XCircleIcon /> : <WarningIcon />} title={note.title} action={action}>
            {note.details.length > 0 && note.details.map((line) => <div key={line}>{line}</div>)}
        </StatusNote>
    );
}
