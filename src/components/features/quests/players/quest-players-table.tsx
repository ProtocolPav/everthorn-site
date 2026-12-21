import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ArrowCounterClockwiseIcon, CircleHalfIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { FilterBar, FilterOptionsPill, FilterSearch } from "@/components/admin/filter-bar.tsx";
import { PlayerName } from "@/components/admin/player-row.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { PLAYER_STATUS_LABELS, PLAYER_STATUS_TONE } from "@/components/features/quests/config/player-status.ts";
import { useOnlinePlayers } from "@/hooks/use-players.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { getLastActivity, getPlayerQuestState, getProgressSummary, sortedObjectives, type PlayerQuestState } from "@/components/features/quests/lib/quest-progress-edit.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestPlayer } from "@/components/features/quests/hooks/use-quest-players.ts";
import type { QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

export const PLAYER_STATUS_FILTERS = ["all", "active", "pending", "completed", "failed", "abandoned"] as const;
export type StatusFilter = (typeof PLAYER_STATUS_FILTERS)[number];


const FILTERS: [StatusFilter, string][] = [
    ["all", "All"],
    ["active", "Playing"],
    ["pending", "Not started"],
    ["completed", "Finished"],
    ["failed", "Failed"],
    ["abandoned", "Dropped"],
];

interface QuestPlayersTableProps {
    quest: QuestOut;
    players: QuestPlayer[];
    onOpenPlayer: (thornyId: number) => void;
    onMarkFinished: (thornyIds: number[]) => void;
    onReset: (thornyIds: number[]) => void;
    onRemove: (thornyIds: number[]) => void;
    /** Shown when the quest hasn't opened, instead of an empty list. */
    emptyMessage?: string;
    /** An "Add player" control for the toolbar. */
    addPlayer?: React.ReactNode;
    /** The status tab and search, kept in the page address by the caller. */
    filter: StatusFilter;
    query: string;
    onFilterChange: (filter: StatusFilter) => void;
    onQueryChange: (query: string) => void;
}

/**
 * Six columns when the card is wide. When it's narrow: select, player, status and edit,
 * with the progress on a second line under the player. Cells place themselves with
 * @max-3xl:, the card's own width.
 */
const ROW_GRID =
    "grid grid-cols-[1.375rem_minmax(0,1fr)_auto_2.5rem] items-center gap-x-3 gap-y-1.5 @3xl:grid-cols-[1.375rem_minmax(0,1.2fr)_6.5rem_minmax(0,1.6fr)_6rem_2.5rem] @3xl:gap-3";

function matchesFilter(status: PlayerQuestState, filter: StatusFilter): boolean {
    return filter === "all" || status === filter;
}

function currentText(quest: QuestOut, progress: QuestProgressOut): string {
    const summary = getProgressSummary(quest, progress);
    if (progress.status === "completed") {
        const took =
            progress.start_time && progress.end_time
                ? ` in ${formatShortDuration((new Date(progress.end_time).getTime() - new Date(progress.start_time).getTime()) / 1000)}`
                : "";
        return `Finished all ${summary.total} objectives${took}`;
    }
    if (getPlayerQuestState(progress) === "pending") return "Accepted, not started yet";
    const objective = summary.currentObjective;
    if (!objective) return "";
    const position = sortedObjectives(quest).findIndex((o) => o.objective_id === objective.objective_id) + 1;
    const prefix = progress.status === "failed" ? "Failed on" : progress.status === "abandoned" ? "Dropped on" : "On";
    if (progress.status !== "active") return `${prefix} ${position} of ${summary.total}: ${objective.description}`;
    // While playing, say how far into the objective they are.
    const progressObjective = progress.objectives.find((o) => o.objective_id === objective.objective_id);
    const done = progressObjective?.target_progress.reduce((sum, target) => sum + (target.count ?? 0), 0) ?? 0;
    const needed = objective.targets.reduce((sum, target) => sum + target.count, 0);
    return `${prefix} ${position} of ${summary.total}: ${objective.description} · ${done} of ${needed}`;
}

function StepBars({ quest, progress }: { quest: QuestOut; progress: QuestProgressOut }) {
    const byId = new Map(progress.objectives.map((objective) => [objective.objective_id, objective.status]));
    const objectives = sortedObjectives(quest);
    const done = objectives.filter((objective) => byId.get(objective.objective_id) === "completed").length;

    return (
        <div className="flex gap-1" role="img" aria-label={`${done} of ${objectives.length} objectives done`}>
            {objectives.map((objective) => {
                const status = byId.get(objective.objective_id) ?? "pending";
                return (
                    <span
                        key={objective.objective_id}
                        className={cn(
                            "h-1 flex-1 rounded-full bg-track",
                            status === "completed" && "bg-green-500",
                            status === "active" && "ring-1 ring-sky-500 ring-inset",
                            status === "failed" && "bg-red-500",
                        )}
                    />
                );
            })}
        </div>
    );
}

/** Everyone on the quest: filter, search, select several, or open one to edit their progress. */
function QuestPlayersTable({
    quest,
    players,
    onOpenPlayer,
    onMarkFinished,
    onReset,
    onRemove,
    emptyMessage,
    addPlayer,
    filter,
    query,
    onFilterChange,
    onQueryChange,
}: QuestPlayersTableProps) {
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [confirmRemove, setConfirmRemove] = useState(false);
    const online = useOnlinePlayers();

    const counts = useMemo(() => {
        const result: Record<StatusFilter, number> = { all: players.length, active: 0, pending: 0, completed: 0, failed: 0, abandoned: 0 };
        for (const player of players) result[getPlayerQuestState(player.progress)] += 1;
        return result;
    }, [players]);

    const visible = players.filter((player) => {
        if (!matchesFilter(getPlayerQuestState(player.progress), filter)) return false;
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
            <p className="rounded-xl bg-row px-5 py-10 text-center text-sm text-muted-foreground">
                {emptyMessage ?? "Nobody has accepted this quest yet."}
            </p>
        );
    }

    return (
        <section aria-label="Players" data-slot="quest-players-table" className="@container flex flex-col gap-2">
            {selectedIds.length === 0 ? (
                <FilterBar className="min-h-9" end={addPlayer}>
                    <FilterSearch value={query} onChange={onQueryChange} placeholder="Search players…" className="sm:w-56" />
                    <FilterOptionsPill
                        label="Status"
                        icon={<CircleHalfIcon />}
                        single
                        options={FILTERS.filter(([value]) => value !== "all").map(([value, label]) => ({ value, label, hint: counts[value] }))}
                        selected={filter === "all" ? [] : [filter]}
                        onSelectedChange={(next) => onFilterChange(next[0] ?? "all")}
                    />
                </FilterBar>
            ) : (
                <div className="flex min-h-9 flex-wrap items-center gap-2 rounded-xl bg-row-live px-3 py-1.5 animate-in fade-in-0">
                    <strong className="mr-1.5 text-sm font-bold">
                        {selectedIds.length} {selectedIds.length === 1 ? "player" : "players"} selected
                    </strong>
                    <Button size="sm" variant="outline" onClick={() => bulk(onMarkFinished)}>Mark finished</Button>
                    <Button size="sm" variant="outline" onClick={() => bulk(onReset)}>Reset progress</Button>
                    <Button size="sm" variant="outline" className="text-red-500" onClick={() => setConfirmRemove(true)}>
                        Remove from quest…
                    </Button>
                    <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(new Set())}>
                        Clear selection
                    </Button>
                </div>
            )}

            <div className={cn(ROW_GRID, "px-3 text-xs text-muted-foreground")}>
                <Checkbox checked={allVisibleSelected} onCheckedChange={toggleAll} aria-label="Select all shown players" />
                <span>Player</span>
                <span>Status</span>
                <span className="@max-3xl:hidden">Progress</span>
                <span className="@max-3xl:hidden">Last active</span>
                <span />
            </div>
            <div className="flex flex-col gap-1.5">
                {visible.map((player) => {
                    const isOnline = online.ids.has(player.thorny_id);
                    const state = getPlayerQuestState(player.progress);
                    return (
                        <div
                            key={player.thorny_id}
                            data-slot="quest-player-row"
                            data-selected={selected.has(player.thorny_id) || undefined}
                            className={cn(
                                ROW_GRID,
                                rowClasses(isOnline),
                                "px-3 py-2 transition-colors hover:bg-row-live data-selected:ring-1 data-selected:ring-sky-500/40",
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
                                className="min-w-0 rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                <PlayerName player={player.player} online={isOnline} size={32} withGamertag />
                            </button>
                            <span className="flex flex-wrap items-center gap-1">
                                <Tag tone={PLAYER_STATUS_TONE[state]} className="w-fit">
                                    {PLAYER_STATUS_LABELS[state]}
                                </Tag>
                                {player.attempts.length > 1 && (
                                    <Tag
                                        icon={<ArrowCounterClockwiseIcon />}
                                        title={`Attempt ${player.attempts.length}. Earlier: ${player.attempts
                                            .slice(1)
                                            .map((attempt) => PLAYER_STATUS_LABELS[getPlayerQuestState(attempt)].toLowerCase())
                                            .join(", ")}`}
                                    >
                                        Try {player.attempts.length}
                                    </Tag>
                                )}
                            </span>
                            <div className="flex min-w-0 flex-col gap-1.5 @max-3xl:col-span-3 @max-3xl:col-start-2 @max-3xl:row-start-2">
                                <StepBars quest={quest} progress={player.progress} />
                                <span className="truncate text-xs text-muted-foreground">{currentText(quest, player.progress)}</span>
                            </div>
                            <span className={cn("text-xs text-muted-foreground @max-3xl:hidden", isOnline && "text-green-500")}>
                                {isOnline ? "Online now" : formatDistanceToNow(getLastActivity(player.progress), { addSuffix: true })}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground @max-3xl:col-start-4 @max-3xl:row-start-1"
                                aria-label={`Edit progress for ${player.username}`}
                                title="Edit progress"
                                onClick={() => onOpenPlayer(player.thorny_id)}
                            >
                                <PencilSimpleIcon />
                            </Button>
                        </div>
                    );
                })}
                {visible.length === 0 && (
                    <div className="flex flex-col items-center gap-3 rounded-xl bg-row px-5 py-8 text-center text-sm text-muted-foreground">
                        No players match this filter.
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                onFilterChange("all");
                                onQueryChange("");
                            }}
                        >
                            Clear filters
                        </Button>
                    </div>
                )}
            </div>
            <p className="px-1 text-xs text-muted-foreground">
                Showing {visible.length} of {players.length} · select players to mark them finished, reset or remove them
            </p>

            <ConfirmDialog
                open={confirmRemove}
                onOpenChange={setConfirmRemove}
                title={`Remove ${selectedIds.length} ${selectedIds.length === 1 ? "player" : "players"} from this quest?`}
                description="Their progress is marked abandoned and still counts in the results. Players who already finished are left as they are."
                confirmLabel="Remove"
                destructive
                onConfirm={() => bulk(onRemove)}
            />
        </section>
    );
}

export { QuestPlayersTable };
