import { useEffect, useState } from "react";
import { formatDate } from "date-fns";
import { CaretLeftIcon, CaretRightIcon, CheckIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { SegmentedControl } from "@/components/common/segmented-control.tsx";
import { PlayerAvatar } from "@/components/features/quests/hub/player-avatar.tsx";
import { PLAYER_STATUS_LABELS } from "@/components/features/quests/hub/quest-progress-status.tsx";
import {
    advanceProgress,
    getProgressSummary,
    resetProgress,
    rollbackProgress,
    setDeaths,
    setProgressStatus,
    setTargetCount,
    sortedObjectives,
    targetLabel,
} from "@/lib/quest-progress-edit.ts";
import { OBJECTIVE_TYPES } from "@/config/quests/form-options.ts";
import { cn } from "@/lib/utils.ts";
import type { PreviewPlayer } from "@/lib/quest-progress-preview.ts";
import type { ObjectiveOut, ObjectiveProgressOut, QuestOut, QuestProgressOut, QuestProgressOutStatus } from "@/api/nexuscore/model";

interface PlayerProgressSheetProps {
    quest: QuestOut;
    /** Everyone on the quest, in table order, for previous and next. */
    players: PreviewPlayer[];
    /** The player being edited; null closes the sheet. */
    thornyId: number | null;
    onSelect: (thornyId: number | null) => void;
    onSave: (thornyId: number, progress: QuestProgressOut) => void;
    onRemove: (thornyId: number) => void;
}

const STATUS_HELP: Record<QuestProgressOutStatus, string> = {
    pending: "Accepted the quest but hasn't started the first objective.",
    active: "Working through the objectives below.",
    completed: "Finished every objective. Rewards are given when you save.",
    failed: "Failed, for example by dying too often. They can no longer finish.",
    abandoned: "Dropped the quest or ran out of time.",
};

const STATUS_ORDER: QuestProgressOutStatus[] = ["pending", "active", "completed", "failed", "abandoned"];

function objectiveTypeLabel(type: string): string {
    return OBJECTIVE_TYPES.find((option) => option.value === type)?.label ?? type;
}

/** Whether every target the objective needs has reached its count ("or" objectives need just one). */
function targetsMet(objective: ObjectiveOut, progress: ObjectiveProgressOut): boolean {
    const met = objective.targets.map((target, index) => (progress.target_progress[index]?.count ?? 0) >= target.count);
    return objective.logic === "or" ? met.some(Boolean) : met.every(Boolean);
}

function Stepper({ value, max, label, disabled, onChange }: { value: number; max: number; label: string; disabled: boolean; onChange: (value: number) => void }) {
    return (
        <div className="flex items-center gap-1.5">
            <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`One less ${label}`}
                disabled={disabled || value <= 0}
                onClick={() => onChange(value - 1)}
            >
                <MinusIcon />
            </Button>
            <span className="min-w-14 text-center text-sm font-bold tabular-nums">
                {value} / {max}
            </span>
            <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`One more ${label}`}
                disabled={disabled || value >= max}
                onClick={() => onChange(value + 1)}
            >
                <PlusIcon />
            </Button>
        </div>
    );
}

/**
 * Edit one player's progress on a quest without leaving the quest page.
 * Changes stay in a draft until Save; leaving with changes asks first.
 */
function PlayerProgressSheet({ quest, players, thornyId, onSelect, onSave, onRemove }: PlayerProgressSheetProps) {
    const index = players.findIndex((player) => player.thorny_id === thornyId);
    const player = index >= 0 ? players[index] : null;
    const [draft, setDraft] = useState<QuestProgressOut | null>(player?.progress ?? null);
    const [pending, setPending] = useState<(() => void) | null>(null);
    const [confirmRemove, setConfirmRemove] = useState(false);

    // Start a fresh draft whenever another player opens.
    useEffect(() => {
        setDraft(player?.progress ?? null);
    }, [thornyId]); // Only on a new player: a save shouldn't reset what's on screen.

    const dirty = Boolean(player && draft && JSON.stringify(draft) !== JSON.stringify(player.progress));

    /** Runs `action` now, or after confirming that unsaved changes may be thrown away. */
    function leave(action: () => void) {
        if (dirty) setPending(() => action);
        else action();
    }

    function edit(change: (progress: QuestProgressOut) => QuestProgressOut) {
        setDraft((current) => (current ? change(current) : current));
    }

    const now = () => new Date().toISOString();
    const objectives = sortedObjectives(quest);
    const summary = draft ? getProgressSummary(quest, draft) : null;
    const progressById = new Map((draft?.objectives ?? []).map((objective) => [objective.objective_id, objective]));

    return (
        <>
            <Sheet open={Boolean(player)} onOpenChange={(open) => !open && leave(() => onSelect(null))}>
                <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
                    {player && draft && summary && (
                        <>
                            <div className="flex items-center gap-3 border-b py-4 pl-5 pr-12">
                                <PlayerAvatar name={player.username} size="lg" />
                                <div className="min-w-0 flex-1">
                                    <SheetTitle className="truncate text-lg font-bold">{player.username}</SheetTitle>
                                    <SheetDescription className="truncate">
                                        {player.gamertag ?? player.role}, on {quest.title}
                                    </SheetDescription>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Previous player"
                                    disabled={index <= 0}
                                    onClick={() => leave(() => onSelect(players[index - 1].thorny_id))}
                                >
                                    <CaretLeftIcon />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Next player"
                                    disabled={index >= players.length - 1}
                                    onClick={() => leave(() => onSelect(players[index + 1].thorny_id))}
                                >
                                    <CaretRightIcon />
                                </Button>
                            </div>

                            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
                                <div className="flex flex-col gap-2">
                                    <span className="text-sm font-semibold">Quest status</span>
                                    <SegmentedControl
                                        label="Quest status"
                                        value={draft.status}
                                        onChange={(status) => edit((progress) => setProgressStatus(quest, progress, status, now()))}
                                        options={STATUS_ORDER.map((status) => ({ value: status, label: PLAYER_STATUS_LABELS[status] }))}
                                        className="w-fit"
                                    />
                                    <p className="text-xs text-muted-foreground">{STATUS_HELP[draft.status]}</p>
                                </div>

                                <dl className="grid grid-cols-3 gap-2 text-sm">
                                    {[
                                        ["Accepted", draft.accept_time],
                                        ["Started", draft.start_time],
                                        ["Finished", draft.end_time],
                                    ].map(([label, value]) => (
                                        <div key={label} className="rounded-lg bg-muted/50 px-3 py-2">
                                            <dt className="text-xs text-muted-foreground">{label}</dt>
                                            <dd>{value ? formatDate(new Date(value), "MMM d, p") : "—"}</dd>
                                        </div>
                                    ))}
                                </dl>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="font-bold">
                                        Objectives{" "}
                                        <span className="font-normal text-muted-foreground">
                                            {summary.completed} of {summary.total} done
                                        </span>
                                    </h3>
                                    <div className="flex gap-1.5">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={summary.completed === 0}
                                            onClick={() => edit((progress) => rollbackProgress(quest, progress))}
                                        >
                                            Step back
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={draft.status === "completed"}
                                            onClick={() => edit((progress) => advanceProgress(quest, progress, now()))}
                                        >
                                            {draft.status === "pending" ? "Start first objective" : "Complete current"}
                                        </Button>
                                    </div>
                                </div>

                                <ol className="flex flex-col gap-2">
                                    {objectives.map((objective, objectiveIndex) => {
                                        const progress = progressById.get(objective.objective_id);
                                        if (!progress) return null;
                                        const done = progress.status === "completed";
                                        const current = summary.currentIndex === objectiveIndex;
                                        const editable = current && draft.status === "active";
                                        const deathsLimit = objective.customizations.maximum_deaths;
                                        const state = done
                                            ? "Done"
                                            : current
                                                ? progress.status === "failed" ? "Failed here" : progress.status === "abandoned" ? "Dropped here" : "Current"
                                                : "Not reached";

                                        return (
                                            <li
                                                key={objective.objective_id}
                                                className={cn(
                                                    "flex flex-col gap-2.5 rounded-xl border p-3.5",
                                                    current && "border-sky-500/60 bg-sky-500/5",
                                                    !done && !current && "opacity-70",
                                                )}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span
                                                        aria-hidden="true"
                                                        className={cn(
                                                            "grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold",
                                                            done && "bg-emerald-500 text-white",
                                                            current && "bg-sky-500 text-white",
                                                        )}
                                                    >
                                                        {done ? <CheckIcon weight="bold" /> : objectiveIndex + 1}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-semibold leading-snug">{objective.description}</p>
                                                        <p className="text-xs text-muted-foreground">{objectiveTypeLabel(objective.objective_type)}</p>
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            "text-xs font-semibold text-muted-foreground",
                                                            done && "text-emerald-700 dark:text-emerald-400",
                                                            current && "text-sky-700 dark:text-sky-300",
                                                            progress.status === "failed" && "text-rose-700 dark:text-rose-300",
                                                        )}
                                                    >
                                                        {state}
                                                    </span>
                                                </div>

                                                <div className="ml-9 flex flex-col gap-2">
                                                    {objective.targets.map((target, targetIndex) => (
                                                        <div key={targetIndex} className="flex items-center justify-between gap-3">
                                                            <span className="min-w-0 truncate text-xs text-muted-foreground">{targetLabel(target)}</span>
                                                            <Stepper
                                                                value={progress.target_progress[targetIndex]?.count ?? 0}
                                                                max={target.count}
                                                                label={targetLabel(target)}
                                                                disabled={!editable}
                                                                onChange={(value) =>
                                                                    edit((current) => {
                                                                        const next = setTargetCount(current, objective.objective_id, targetIndex, value);
                                                                        const updated = next.objectives.find((o) => o.objective_id === objective.objective_id);
                                                                        // Reaching the count completes the objective, like it would in game.
                                                                        return updated && targetsMet(objective, updated) ? advanceProgress(quest, next, now()) : next;
                                                                    })
                                                                }
                                                            />
                                                        </div>
                                                    ))}
                                                    {deathsLimit && (
                                                        <div className="flex items-center justify-between gap-3">
                                                            <span className="text-xs text-muted-foreground">
                                                                Deaths{deathsLimit.fail ? ", fails the quest past the limit" : ""}
                                                            </span>
                                                            <Stepper
                                                                value={progress.customization_progress.maximum_deaths?.deaths ?? 0}
                                                                max={deathsLimit.deaths}
                                                                label="death"
                                                                disabled={!current}
                                                                onChange={(value) => edit((current) => setDeaths(current, objective.objective_id, value))}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>

                                <div className="flex flex-wrap gap-2 border-t pt-4">
                                    <Button variant="outline" onClick={() => edit(resetProgress)}>Reset progress</Button>
                                    <Button variant="outline" className="text-destructive" onClick={() => setConfirmRemove(true)}>
                                        Remove from quest…
                                    </Button>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 border-t bg-muted/30 px-5 py-3.5">
                                <span className="text-xs text-muted-foreground">{dirty ? "Unsaved changes" : "No changes"}</span>
                                <Button variant="ghost" className="ml-auto" onClick={() => leave(() => onSelect(null))}>
                                    Cancel
                                </Button>
                                <Button disabled={!dirty} onClick={() => onSave(player.thorny_id, draft)}>
                                    Save changes
                                </Button>
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>

            <ConfirmDialog
                open={pending !== null}
                onOpenChange={(open) => !open && setPending(null)}
                title={`Discard changes to ${player?.username ?? "this player"}?`}
                description="Their progress stays as it was before you started editing."
                confirmLabel="Discard"
                cancelLabel="Keep editing"
                destructive
                onConfirm={() => {
                    const action = pending;
                    setPending(null);
                    action?.();
                }}
            />
            <ConfirmDialog
                open={confirmRemove}
                onOpenChange={setConfirmRemove}
                title={`Remove ${player?.username ?? "this player"} from ${quest.title}?`}
                description="Their progress is deleted. They can accept the quest again while it is live."
                confirmLabel="Remove"
                destructive
                onConfirm={() => player && onRemove(player.thorny_id)}
            />
        </>
    );
}

export { PlayerProgressSheet };
