import { Link } from "@tanstack/react-router";
import { UserIcon } from "@phosphor-icons/react";

import { FilterThisButton } from "@/components/admin/filter-bar.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { PlayerName, type AdminPlayer } from "@/components/admin/player-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import type { Tone } from "@/components/admin/tone.ts";
import type { ConsoleCommandOut } from "@/lib/nexuscore-console.ts";
import { cn } from "@/lib/utils.ts";

const STATUS: Record<ConsoleCommandOut["status"], { label: string; tone: Tone; meaning: string }> = {
    pending: { label: "Pending", tone: "grey", meaning: "Being sent right now" },
    sent: { label: "Sent", tone: "green", meaning: "The server took it. It may still not have worked in game" },
    rejected: { label: "Rejected", tone: "red", meaning: "They aren't allowed to send commands, so it wasn't sent" },
    failed: { label: "Failed", tone: "red", meaning: "It wasn't sent" },
    unknown: { label: "Unknown", tone: "amber", meaning: "It may or may not have run" },
};

/** Player · Command · Result · Time. Shared by the header and the rows. */
const COMMAND_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)_5.5rem_4.5rem] @3xl:items-center";

/** Column headings for the rows below. Hidden on narrow screens, where rows stack. */
function CommandHeader() {
    return (
        <div className={cn(COMMAND_GRID, "hidden px-3 text-xs text-muted-foreground @3xl:grid")}>
            <span>Sent by</span>
            <span>Command</span>
            <span>Result</span>
            <span className="text-right">Time</span>
        </div>
    );
}

interface CommandRowProps {
    entry: ConsoleCommandOut;
    /** Undefined when they aren't a member, or while the member list loads. */
    player: AdminPlayer | undefined;
    /** Narrow the log to this row's player; shown on hover. */
    onFilterPlayer: (thornyId: number) => void;
}

function CommandRow({ entry, player, onFilterPlayer }: CommandRowProps) {
    const { thorny_id: thornyId } = entry;
    const status = STATUS[entry.status];
    const time = new Date(entry.time);

    return (
        <div data-slot="command-row" className={cn(rowClasses(false), COMMAND_GRID, "group/row px-3 py-2")}>
            <div className="flex min-w-0 items-center gap-1">
                {thornyId !== null && player ? (
                    <>
                        <Link
                            to="/admin/players/$thornyId"
                            params={{ thornyId: `${thornyId}` }}
                            className="min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <PlayerName player={player} size={32} withGamertag />
                        </Link>
                        <FilterThisButton label={`Only ${player.name}`} onClick={() => onFilterPlayer(thornyId)} />
                    </>
                ) : (
                    <span className="flex min-w-0 items-center gap-2">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <UserIcon />
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-sm leading-5">{thornyId === null ? "Not a member" : `Player ${thornyId}`}</span>
                            <span className="block truncate font-mono text-xs leading-4 text-muted-foreground" title="Discord ID">
                                {entry.discord_id}
                            </span>
                        </span>
                    </span>
                )}
            </div>

            <div className="order-last col-span-2 min-w-0 @3xl:order-none @3xl:col-span-1">
                {/* Plain text, exactly as typed, spaces and line breaks included */}
                <p className="font-mono text-xs leading-5 break-words whitespace-pre-wrap">{entry.command}</p>
                {entry.error && <p className="text-xs leading-4 break-words text-muted-foreground">{entry.error}</p>}
            </div>

            <div className="flex flex-col items-end gap-1 @3xl:contents">
                <Tag tone={status.tone} title={status.meaning} className="justify-self-start">
                    {status.label}
                </Tag>
                <span className="text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums" title={time.toLocaleString()}>
                    {time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })}
                </span>
            </div>
        </div>
    );
}

export { CommandHeader, CommandRow };
