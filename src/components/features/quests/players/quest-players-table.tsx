import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { MagnifyingGlassIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { SegmentedControl } from "@/components/common/segmented-control.tsx";
import { PlayerAvatar } from "@/components/features/quests/hub/player-avatar.tsx";
import { PlayerStatusPill } from "@/components/features/quests/hub/quest-progress-status.tsx";
import { getProgressSummary, sortedObjectives } from "@/lib/quest-progress-edit.ts";
import { cn } from "@/lib/utils.ts";
import type { PreviewPlayer } from "@/lib/quest-progress-preview.ts";
import type { QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

type StatusFilter = "all" | "playing" | "completed" | "failed" | "abandoned";

interface QuestPlayersTableProps {
    quest: QuestOut;
    players: PreviewPlayer[];
    onOpenPlayer: (thornyId: number) => void;
    onMarkFinished: (thornyIds: number[]) => void;
    onReset: (thornyIds: number[]) => void;
    onRemove: (thornyIds: number[]) => void;
    /** Shown when the quest hasn't opened, instead of an empty list. */
    emptyMessage?: string;
    /** An "Add player" control for the toolbar. */
    addPlayer?: React.ReactNode;
}

const ROW_GRID = "grid grid-cols-[1.375rem_minmax(0,1.2fr)_6.5rem_minmax(0,1.6fr)_6rem_2.5rem] items-center gap-3";

function matchesFilter(status: QuestProgressOut["status"], filter: StatusFilter): boolean {
    if (filter === "all") return true;
    if (filter === "playing") return status === "active" || status === "pending";
    return status === filter;
}

/** The latest time anything happened on this attempt. */
function lastActivity(progress: QuestProgressOut): Date {
    const times = [progress.accept_time, progress.start_time, progress.end_time, ...progress.objectives.flatMap((o) => [o.start_time, o.end_time])]
        .filter((value): value is string => Boolean(value))
        .map((value) => new Date(value).getTime());
    return new Date(Math.max(...times));
}

function currentText(quest: QuestOut, progress: QuestProgressOut): string {
    const summary = getProgressSummary(quest, progress);
    if (progress.status === "completed") return `Finished all ${summary.total} objectives`;
    if (progress.status === "pending") return "Accepted, not started yet";
    const objective = summary.currentObjective;
    if (!objective) return "";
    const prefix = progress.status === "failed" ? "Failed at" : progress.status === "abandoned" ? "Dropped at" : "On";
    if (progress.status !== "active") return `${prefix}: ${objective.description}`;
    // While playing, say how far into the objective they are.
    const progressObjective = progress.objectives.find((o) => o.objective_id === objective.objective_id);
    const done = progressObjective?.target_progress.reduce((sum, target) => sum + (target.count ?? 0), 0) ?? 0;
    const needed = objective.targets.reduce((sum, target) => sum + target.count, 0);
    return `${prefix}: ${objective.description}, ${done} of ${needed}`;
}

function StepBars({ quest, progress }: { quest: QuestOut; progress: QuestProgressOut }) {
    const byId = new Map(progress.objectives.map((objective) => [objective.objective_id, objective.status]));
    const objectives = sortedObjectives(quest);
    const done = objectives.filter((objective) => byId.get(objective.objective_id) === "completed").length;

    return (
        <div className="flex gap-0.5" role="img" aria-label={`${done} of ${objectives.length} objectives done`}>
            {objectives.map((objective) => {
                const status = byId.get(objective.objective_id) ?? "pending";
                return (
                    <span
                        key={objective.objective_id}
                        className={cn(
                            "h-1.5 flex-1 rounded-sm bg-muted",
                            status === "completed" && (progress.status === "completed" ? "bg-emerald-500" : "bg-lapis"),
                            status === "active" && "ring-[1.5px] ring-inset ring-lapis",
                            status === "failed" && "bg-rose-500",
                        )}
                    />
                );
            })}
        </div>
    );
}

/** Everyone on the quest: filter, search, select several, or open one to edit their progress. */
function QuestPlayersTable({ quest, players, onOpenPlayer, onMarkFinished, onReset, onRemove, emptyMessage, addPlayer }: QuestPlayersTableProps) {
    const [filter, setFilter] = useState<StatusFilter>("all");
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [confirmRemove, setConfirmRemove] = useState(false);

    const counts = useMemo(() => {
        const result: Record<StatusFilter, number> = { all: players.length, playing: 0, completed: 0, failed: 0, abandoned: 0 };
        for (const player of players) {
            const status = player.progress.status;
            result[status === "active" || status === "pending" ? "playing" : status] += 1;
        }
        return result;
    }, [players]);

    const visible = players.filter((player) => {
        if (!matchesFilter(player.progress.status, filter)) return false;
        const q = query.trim().toLowerCase();
        return !q || player.username.toLowerCase().includes(q) || (player.gamertag ?? "").toLowerCase().includes(q);
    });

    const selectedIds = [...selected].filter((id) => players.some((player) => player.thorny_id === id));
    const allVisibleSelected = visible.length > 0 && visible.every((player) => selected.has(player.thorny_id));

    function toggle(thornyId: number) {
        setSelected((current) => {
            const next = new Set(current);
            if (next.has(thornyId)) next.delete(thornyId);
            else next.add(thornyId);
            return next;
        });
    }

    function toggleAll() {
        setSelected(allVisibleSelected ? new Set() : new Set(visible.map((player) => player.thorny_id)));
    }

    function bulk(action: (ids: number[]) => void) {
        action(selectedIds);
        setSelected(new Set());
    }

    if (players.length === 0) {
        return (
            <p className="rounded-xl border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
                {emptyMessage ?? "Nobody has accepted this quest yet."}
            </p>
        );
    }

    return (
        <section aria-label="Players" data-slot="quest-players-table" className="overflow-hidden rounded-xl border bg-card">
            {selectedIds.length === 0 ? (
                <div className="flex flex-wrap items-center gap-2.5 border-b px-4 py-3">
                    <SegmentedControl
                        label="Player status"
                        value={filter}
                        onChange={setFilter}
                        options={(
                            [
                                ["all", "All"],
                                ["playing", "Playing"],
                                ["completed", "Finished"],
                                ["failed", "Failed"],
                                ["abandoned", "Dropped"],
                            ] as const
                        ).map(([value, label]) => ({
                            value,
                            label,
                            suffix: <span className="font-normal tabular-nums text-muted-foreground">{counts[value]}</span>,
                        }))}
                    />
                    <InputGroup className="h-10 flex-[1_1_12rem]">
                        <InputGroupAddon>
                            <MagnifyingGlassIcon />
                        </InputGroupAddon>
                        <InputGroupInput
                            type="search"
                            aria-label="Find a player"
                            placeholder="Name or gamertag"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </InputGroup>
                    {addPlayer}
                </div>
            ) : (
                <div className="flex min-h-16 flex-wrap items-center gap-2.5 border-b bg-lapis-soft px-4 py-3 animate-in fade-in-0">
                    <strong className="mr-1.5 text-sm">
                        {selectedIds.length} {selectedIds.length === 1 ? "player" : "players"} selected
                    </strong>
                    <Button size="sm" variant="outline" onClick={() => bulk(onMarkFinished)}>Mark finished</Button>
                    <Button size="sm" variant="outline" onClick={() => bulk(onReset)}>Reset progress</Button>
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => setConfirmRemove(true)}>
                        Remove from quest…
                    </Button>
                    <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(new Set())}>
                        Clear selection
                    </Button>
                </div>
            )}

            <div className="overflow-x-auto">
                <div className="min-w-[44rem]">
                    <div className={cn(ROW_GRID, "border-b px-4 py-2 text-xs text-muted-foreground")}>
                        <Checkbox checked={allVisibleSelected} onCheckedChange={toggleAll} aria-label="Select all shown players" />
                        <span>Player</span>
                        <span>Status</span>
                        <span>Progress</span>
                        <span>Last active</span>
                        <span />
                    </div>
                    {visible.map((player) => (
                        <div
                            key={player.thorny_id}
                            data-slot="quest-player-row"
                            className={cn(
                                ROW_GRID,
                                "border-b px-4 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30",
                                selected.has(player.thorny_id) && "bg-lapis-soft",
                            )}
                        >
                            <Checkbox
                                checked={selected.has(player.thorny_id)}
                                onCheckedChange={() => toggle(player.thorny_id)}
                                aria-label={`Select ${player.username}`}
                            />
                            <button
                                type="button"
                                onClick={() => onOpenPlayer(player.thorny_id)}
                                className="flex min-w-0 items-center gap-2.5 rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                <PlayerAvatar name={player.username} />
                                <span className="flex min-w-0 flex-col">
                                    <span className="truncate text-sm font-bold">{player.username}</span>
                                    <span className="truncate text-xs text-muted-foreground">{player.gamertag ?? player.role}</span>
                                </span>
                            </button>
                            <PlayerStatusPill status={player.progress.status} />
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <StepBars quest={quest} progress={player.progress} />
                                <span className="truncate text-xs text-muted-foreground">{currentText(quest, player.progress)}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(lastActivity(player.progress), { addSuffix: true })}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-lapis-ink hover:text-lapis-ink"
                                aria-label={`Edit progress for ${player.username}`}
                                title="Edit progress"
                                onClick={() => onOpenPlayer(player.thorny_id)}
                            >
                                <PencilSimpleIcon />
                            </Button>
                        </div>
                    ))}
                    {visible.length === 0 && (
                        <p className="px-5 py-8 text-center text-sm text-muted-foreground">No players match this filter.</p>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={confirmRemove}
                onOpenChange={setConfirmRemove}
                title={`Remove ${selectedIds.length} ${selectedIds.length === 1 ? "player" : "players"} from this quest?`}
                description="Their progress is deleted. They can accept the quest again while it is live."
                confirmLabel="Remove"
                destructive
                onConfirm={() => bulk(onRemove)}
            />
        </section>
    );
}

export { QuestPlayersTable };
