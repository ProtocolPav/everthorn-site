import { useEffect, useState } from "react";
import { formatDate, formatDistanceToNow } from "date-fns";
import { CaretLeftIcon, CaretRightIcon, CheckIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { PLAYER_STATUS_LABELS, PLAYER_STATUS_TONE } from "@/components/features/quests/config/player-status.ts";
import {
    advanceProgress,
    getLastActivity,
    getPlayerQuestState,
    getProgressSummary,
    resetProgress,
    rollbackProgress,
    setDeaths,
    setProgressStatus,
    setTargetCount,
    sortedObjectives,
    targetLabel,
    type PlayerQuestState,
} from "@/components/features/quests/lib/quest-progress-edit.ts";
import { formatDuration, formatShortDuration } from "@/lib/format.ts";
import { OBJECTIVE_TYPES } from "@/components/features/quests/config/form-options.ts";
import { cn } from "@/lib/utils.ts";
import { isProgressFinished } from "@/components/features/quests/lib/quest-lifecycle.ts";
import type { QuestPlayer } from "@/components/features/quests/hooks/use-quest-players.ts";
import type { ObjectiveOut, ObjectiveProgressOut, QuestOut, QuestProgressOut } from "@/api/nexuscore/model";

interface PlayerProgressSheetProps {
    quest: QuestOut;
    /** Everyone on the quest, in table order, for previous and next. */
    players: QuestPlayer[];
    /** The player being edited; null closes the sheet. */
    thornyId: number | null;
    onSelect: (thornyId: number | null) => void;
    /** Resolves to the saved progress, or null if it couldn't be saved. */
    onSave: (thornyId: number, progress: QuestProgressOut) => Promise<QuestProgressOut | null>;
    onRemove: (thornyId: number) => void;
}

const STATUS_HELP: Record<PlayerQuestState, string> = {
    pending: "Accepted the quest but hasn't started it in game. It starts when they next play.",
    active: "Working through the objectives below.",
    completed: "Finished every objective. Rewards are given when you save.",
    failed: "Failed, for example by dying too often. They can no longer finish.",
    abandoned: "Dropped the quest or ran out of time.",
};

const STATUS_ORDER: PlayerQuestState[] = ["pending", "active", "completed", "failed", "abandoned"];

function objectiveMeta(objective: ObjectiveOut): string {
    const type = OBJECTIVE_TYPES.find((option) => option.value === objective.objective_type)?.label ?? objective.objective_type;
    const targets = objective.targets.map(targetLabel).filter(Boolean).join(", ");
    const timer = objective.customizations.timer ? `${formatDuration(objective.customizations.timer.seconds)} timer` : null;
    return [type, targets, timer].filter(Boolean).join(", ");
}

/** Whether every target the objective needs has reached its count ("or" objectives need just one). */
function targetsMet(objective: ObjectiveOut, progress: ObjectiveProgressOut): boolean {
    const met = objective.targets.map((target, index) => (progress.target_progress[index]?.count ?? 0) >= target.count);
    return objective.logic === "or" ? met.some(Boolean) : met.every(Boolean);
}

/** How an attempt went, in a few words: when it was accepted and how it ended. */
function attemptText(attempt: QuestProgressOut): string {
    const accepted = `Accepted ${formatDate(new Date(attempt.accept_time), "MMM d, yyyy")}`;
    if (attempt.status === "completed" && attempt.start_time && attempt.end_time) {
        const seconds = (new Date(attempt.end_time).getTime() - new Date(attempt.start_time).getTime()) / 1000;
        return `${accepted} · finished in ${formatShortDuration(seconds)}`;
    }
    if ((attempt.status === "failed" || attempt.status === "abandoned") && attempt.end_time) {
        return `${accepted} · ${attempt.status === "failed" ? "failed" : "dropped"} ${formatDate(new Date(attempt.end_time), "MMM d")}`;
    }
    return accepted;
}

/** Every go a player has had at the quest, newest first. Edits change the newest. */
function AttemptList({ attempts }: { attempts: QuestProgressOut[] }) {
    return (
        <div data-slot="attempt-list" className="flex flex-col gap-2">
            <span className="font-bold">
                Attempts <span className="font-normal text-muted-foreground">{attempts.length}</span>
            </span>
            <ol className="flex flex-col gap-1">
                {attempts.map((attempt, index) => (
                    <li
                        key={attempt.progress_id}
                        className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2",
                            index === 0 ? "bg-row-live" : "bg-row text-muted-foreground",
                        )}
                    >
                        <span className="w-16 shrink-0 text-xs font-bold tabular-nums">Try {attempts.length - index}</span>
                        <span className="min-w-0 flex-1 truncate text-xs">{attemptText(attempt)}</span>
                        <Tag tone={PLAYER_STATUS_TONE[getPlayerQuestState(attempt)]}>{PLAYER_STATUS_LABELS[getPlayerQuestState(attempt)]}</Tag>
                    </li>
                ))}
            </ol>
            <p className="text-xs text-muted-foreground">Changes below apply to the newest attempt.</p>
        </div>
    );
}

function CountButton({ label, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
    return (
        <Button type="button" variant="outline" size="icon-sm" aria-label={label} {...props}>
            {props.children}
        </Button>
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
    const [saving, setSaving] = useState(false);
    // Nexuscore treats finished progress as final, so it can only be looked at.
    const locked = player ? isProgressFinished(player.progress.status) : false;

    // Start a fresh draft whenever another player opens, or once the players load when the
    // panel was opened from a link. Not on every change: a save shouldn't reset what's on screen.
    const playerLoaded = player !== null;
    useEffect(() => {
        setDraft(player?.progress ?? null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [thornyId, playerLoaded]);

    const dirty = Boolean(player && draft && JSON.stringify(draft) !== JSON.stringify(player.progress));

    /** Runs `action` now, or after confirming that unsaved changes may be thrown away. */
    function leave(action: () => void) {
        if (dirty) setPending(() => action);
        else action();
    }

    function edit(change: (progress: QuestProgressOut) => QuestProgressOut) {
        setDraft((current) => (current ? change(current) : current));
    }

    async function save() {
        if (!player || !draft) return;
        setSaving(true);
        const saved = await onSave(player.thorny_id, draft);
        setSaving(false);
        // Show nexuscore's copy, so the draft matches what was stored.
        if (saved) setDraft(saved);
    }

    const now = () => new Date().toISOString();
    const objectives = sortedObjectives(quest);
    const summary = draft ? getProgressSummary(quest, draft) : null;
    const playerState = draft ? getPlayerQuestState(draft) : null;
    const progressById = new Map((draft?.objectives ?? []).map((objective) => [objective.objective_id, objective]));

    // Deaths count on the objective the player is on.
    const currentObjective = summary?.currentObjective ?? null;
    const deathLimit = currentObjective?.customizations.maximum_deaths ?? null;
    const currentProgress = currentObjective ? progressById.get(currentObjective.objective_id) : undefined;
    const deaths = currentProgress?.customization_progress.maximum_deaths?.deaths ?? 0;

    return (
        <>
            <Sheet open={Boolean(player)} onOpenChange={(open) => !open && leave(() => onSelect(null))}>
                <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-[35rem]">
                    {player && draft && summary && (
                        <>
                            <div className="flex items-center gap-3 border-b py-4 pl-5 pr-12">
                                <PlayerHead xuid={player.player.xuid} name={player.username} patron={player.player.patron} size={56} />
                                <div className="min-w-0 flex-1">
                                    <SheetTitle className="truncate text-xl font-bold">{player.username}</SheetTitle>
                                    <SheetDescription className="truncate text-[13px]">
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

                            <fieldset
                                disabled={locked || saving}
                                className="m-0 flex min-w-0 flex-1 flex-col gap-[18px] overflow-y-auto border-0 px-5 py-[18px]"
                            >
                                {player.attempts.length > 1 && <AttemptList attempts={player.attempts} />}
                                {locked && (
                                    <p className="rounded-xl bg-row px-3 py-2.5 text-[13px] text-muted-foreground">
                                        {player.username} has finished this quest, so their progress can't be changed.
                                    </p>
                                )}
                                <div className="flex flex-col gap-2">
                                    <span className="font-bold">Quest status</span>
                                    <ToggleGroup
                                        type="single"
                                        variant="outline"
                                        size="sm"
                                        aria-label="Quest status"
                                        value={playerState ?? undefined}
                                        // A single ToggleGroup lets you unselect; a status is always set.
                                        onValueChange={(status) =>
                                            status && edit((progress) => setProgressStatus(quest, progress, status as PlayerQuestState, now()))
                                        }
                                    >
                                        {STATUS_ORDER.map((status) => (
                                            <ToggleGroupItem key={status} value={status}>
                                                {PLAYER_STATUS_LABELS[status]}
                                            </ToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                    {playerState && <p className="text-[13px] text-muted-foreground">{STATUS_HELP[playerState]}</p>}
                                </div>

                                <dl className="grid grid-cols-3 gap-2">
                                    <div className="rounded-xl bg-row px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Accepted</dt>
                                        <dd className="mt-0.5 text-sm">{formatDate(new Date(draft.accept_time), "MMM d")}</dd>
                                    </div>
                                    <div className="rounded-xl bg-row px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Last seen</dt>
                                        <dd className="mt-0.5 text-sm">{formatDistanceToNow(getLastActivity(draft), { addSuffix: true })}</dd>
                                    </div>
                                    <div className="rounded-xl bg-row px-3 py-2.5">
                                        <dt className="text-xs text-muted-foreground">Deaths</dt>
                                        <dd className="mt-0.5 flex items-center gap-1.5 text-sm">
                                            {deathLimit && currentObjective ? (
                                                <>
                                                    <CountButton
                                                        label="One fewer death"
                                                        className="size-6"
                                                        disabled={deaths <= 0}
                                                        onClick={() => edit((progress) => setDeaths(progress, currentObjective.objective_id, deaths - 1))}
                                                    >
                                                        <MinusIcon />
                                                    </CountButton>
                                                    <span className="tabular-nums">
                                                        {deaths} of {deathLimit.deaths}
                                                    </span>
                                                    <CountButton
                                                        label="One more death"
                                                        className="size-6"
                                                        disabled={deaths >= deathLimit.deaths}
                                                        onClick={() => edit((progress) => setDeaths(progress, currentObjective.objective_id, deaths + 1))}
                                                    >
                                                        <PlusIcon />
                                                    </CountButton>
                                                </>
                                            ) : (
                                                <span className="text-muted-foreground">No limit</span>
                                            )}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-bold tracking-normal">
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
                                            {playerState === "pending" ? "Start first objective" : "Complete current"}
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
                                        const failed = progress.status === "failed";
                                        const state = done
                                            ? "Done"
                                            : current
                                                ? failed ? "Failed here" : progress.status === "abandoned" ? "Dropped here" : "Current"
                                                : playerState === "pending" && objectiveIndex === 0 ? "Up next" : "Locked";

                                        return (
                                            <li
                                                key={objective.objective_id}
                                                className={cn(
                                                    "flex flex-col gap-2.5 rounded-xl bg-row px-3.5 py-3",
                                                    current && "bg-row-live ring-1 ring-sky-500/40 ring-inset",
                                                    !done && !current && "opacity-70",
                                                )}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span
                                                        aria-hidden="true"
                                                        className={cn(
                                                            "grid size-[26px] shrink-0 place-items-center rounded-full bg-background text-xs font-bold text-muted-foreground",
                                                            done && "bg-green-500 text-green-950",
                                                            current && "bg-sky-500 text-sky-950",
                                                        )}
                                                    >
                                                        {done ? <CheckIcon weight="bold" /> : objectiveIndex + 1}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-bold leading-snug">{objective.description}</p>
                                                        <p className="text-[13px] text-muted-foreground">{objectiveMeta(objective)}</p>
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            "text-xs font-bold text-muted-foreground",
                                                            done && "text-green-500",
                                                            current && "text-sky-500",
                                                            failed && "text-red-500",
                                                        )}
                                                    >
                                                        {state}
                                                    </span>
                                                </div>

                                                {objective.targets.map((target, targetIndex) => {
                                                    const count = progress.target_progress[targetIndex]?.count ?? 0;
                                                    const label = targetLabel(target);
                                                    return (
                                                        <div key={targetIndex} className="ml-[38px] flex flex-col gap-1">
                                                            {objective.targets.length > 1 && <span className="text-xs text-muted-foreground">{label}</span>}
                                                            <div className="flex items-center gap-2.5">
                                                                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                                                                    <span
                                                                        className={cn("block h-full", done ? "bg-green-500" : "bg-sky-500")}
                                                                        style={{ width: `${Math.min(100, (count / Math.max(target.count, 1)) * 100)}%` }}
                                                                    />
                                                                </span>
                                                                <CountButton
                                                                    label={`One less ${label} on objective ${objectiveIndex + 1}`}
                                                                    className="size-[30px]"
                                                                    disabled={!editable || count <= 0}
                                                                    onClick={() => edit((current) => setTargetCount(current, objective.objective_id, targetIndex, count - 1))}
                                                                >
                                                                    <MinusIcon />
                                                                </CountButton>
                                                                <span className="min-w-[54px] text-center text-sm font-bold tabular-nums">
                                                                    {count} / {target.count}
                                                                </span>
                                                                <CountButton
                                                                    label={`One more ${label} on objective ${objectiveIndex + 1}`}
                                                                    className="size-[30px]"
                                                                    disabled={!editable || count >= target.count}
                                                                    onClick={() =>
                                                                        edit((current) => {
                                                                            const next = setTargetCount(current, objective.objective_id, targetIndex, count + 1);
                                                                            const updated = next.objectives.find((o) => o.objective_id === objective.objective_id);
                                                                            // Reaching the count completes the objective, as it would in game.
                                                                            return updated && targetsMet(objective, updated) ? advanceProgress(quest, next, now()) : next;
                                                                        })
                                                                    }
                                                                >
                                                                    <PlusIcon />
                                                                </CountButton>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </li>
                                        );
                                    })}
                                </ol>

                                <div className="flex flex-wrap gap-2 border-t pt-3.5">
                                    <Button variant="outline" onClick={() => edit(resetProgress)}>Reset progress</Button>
                                    <Button variant="outline" className="text-red-500" onClick={() => setConfirmRemove(true)}>
                                        Remove from quest…
                                    </Button>
                                </div>
                            </fieldset>

                            <div className="flex items-center gap-2 border-t bg-card px-5 py-3.5">
                                <span className="text-[13px] text-muted-foreground">
                                    {saving ? "Saving…" : dirty ? "Unsaved changes" : "No changes"}
                                </span>
                                <Button variant="ghost" className="ml-auto" onClick={() => leave(() => onSelect(null))}>
                                    Cancel
                                </Button>
                                <Button disabled={!dirty || saving || locked} onClick={save}>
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
                description="Their progress is marked abandoned and still counts in the results. They can accept the quest again while it is live."
                confirmLabel="Remove"
                destructive
                onConfirm={() => player && onRemove(player.thorny_id)}
            />
        </>
    );
}

export { PlayerProgressSheet };
