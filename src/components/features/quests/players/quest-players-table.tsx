import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { MagnifyingGlassIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { PlayerAvatar } from "@/components/features/quests/hub/player-avatar.tsx";
import { PlayerStatusPill } from "@/components/features/quests/hub/quest-progress-status.tsx";
import { getLastActivity, getProgressSummary, sortedObjectives } from "@/lib/quest-progress-edit.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestPlayer } from "@/hooks/use-quest-players.ts";
import type { QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

type StatusFilter = "all" | "playing" | "completed" | "failed" | "abandoned";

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
}

/**
 * Six columns when the card is wide. When it's narrow: select, player, status and edit,
 * with the progress on a second line under the player. Cells place themselves with
 * @max-3xl:, the card's own width.
 */
const ROW_GRID =
    "grid grid-cols-[1.375rem_minmax(0,1fr)_auto_2.5rem] items-center gap-x-3 gap-y-1.5 @3xl:grid-cols-[1.375rem_minmax(0,1.2fr)_6.5rem_minmax(0,1.6fr)_6rem_2.5rem] @3xl:gap-3";

function matchesFilter(status: QuestProgressOut["status"], filter: StatusFilter): boolean {
    if (filter === "all") return true;
    if (filter === "playing") return status === "active" || status === "pending";
    return status === filter;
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
        <section aria-label="Players" data-slot="quest-players-table" className="@container overflow-hidden rounded-xl border bg-card">
            {selectedIds.length === 0 ? (
                <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
                    <Tabs value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
                        <TabsList aria-label="Player status">
                            {(
                                [
                                    ["all", "All"],
                                    ["playing", "Playing"],
                                    ["completed", "Finished"],
                                    ["failed", "Failed"],
                                    ["abandoned", "Dropped"],
                                ] as const
                            ).map(([value, label]) => (
                                <TabsTrigger key={value} value={value}>
                                    {label}
                                    <span className="tabular-nums text-muted-foreground">{counts[value]}</span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                    <InputGroup className="h-8 flex-[1_1_12rem]">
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
                <div className="flex min-h-[53px] flex-wrap items-center gap-2 border-b bg-lapis-soft px-4 py-2.5 animate-in fade-in-0">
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

            <ScrollArea horizontal viewportClassName="max-h-[min(36rem,60vh)]">
                <div className="@3xl:min-w-[44rem]">
                    <div className={cn(ROW_GRID, "sticky top-0 z-10 border-b bg-card px-4 py-2 text-xs text-muted-foreground")}>
                        <Checkbox checked={allVisibleSelected} onCheckedChange={toggleAll} aria-label="Select all shown players" />
                        <span>Player</span>
                        <span>Status</span>
                        <span className="@max-3xl:hidden">Progress</span>
                        <span className="@max-3xl:hidden">Last active</span>
                        <span />
                    </div>
                    {visible.map((player) => (
                        <div
                            key={player.thorny_id}
                            data-slot="quest-player-row"
                            className={cn(
                                ROW_GRID,
                                "border-b px-4 py-2 transition-colors last:border-b-0 hover:bg-muted/30",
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
                            <div className="flex min-w-0 flex-col gap-1.5 @max-3xl:col-span-3 @max-3xl:col-start-2 @max-3xl:row-start-2">
                                <StepBars quest={quest} progress={player.progress} />
                                <span className="truncate text-xs text-muted-foreground">{currentText(quest, player.progress)}</span>
                            </div>
                            <span className="text-xs text-muted-foreground @max-3xl:hidden">
                                {formatDistanceToNow(getLastActivity(player.progress), { addSuffix: true })}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-lapis-ink hover:text-lapis-ink @max-3xl:col-start-4 @max-3xl:row-start-1"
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
            </ScrollArea>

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
