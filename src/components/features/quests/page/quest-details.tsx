import { formatDate } from "date-fns";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { questTypeName } from "@/components/features/quests/quest-type-badge.tsx";
import { objectiveShortLabel, sortedObjectives } from "@/lib/quest-progress-edit.ts";
import { pluralDays } from "@/lib/quest-board.ts";
import { formatDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, RewardOut } from "@/api/nexuscore/model";

/** Objectives listed before the rest collapse into "+N more". */
const OBJECTIVES_SHOWN = 6;

function rewardText(reward: RewardOut): string {
    if (reward.balance != null) return `${reward.balance.toLocaleString()} nugs`;
    const name = reward.display_name || reward.item?.replace(/^[a-z_]+:/, "").replace(/_/g, " ") || "Item";
    return reward.count && reward.count > 1 ? `${reward.count} × ${name}` : name;
}

function Fact({ label, children, warn = false }: { label: string; children: React.ReactNode; warn?: boolean }) {
    return (
        <div className="flex items-baseline justify-between gap-4 py-1.5">
            <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
            <dd className={cn("min-w-0 truncate text-right text-[13px]", warn && "text-amber-800 dark:text-amber-300")}>{children}</dd>
        </div>
    );
}

/** The quest at a glance: when it runs, what it asks, what it gives. Changes go through the editor. */
function QuestDetails({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const objectives = sortedObjectives(quest);
    const rewards = objectives.flatMap((objective) => objective.rewards);
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    const deathLimits = objectives.map((objective) => objective.customizations.maximum_deaths?.deaths).filter((value): value is number => value != null);
    const hidden = objectives.length - OBJECTIVES_SHOWN;

    return (
        <aside aria-labelledby="quest-details-heading" data-slot="quest-details" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <h2 id="quest-details-heading" className="text-sm font-semibold">Quest details</h2>

            <dl className="-my-1.5 divide-y">
                <Fact label="Runs">
                    {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")}
                    <span className="text-muted-foreground">, {pluralDays(days)}</span>
                </Fact>
                <Fact label="Type">{questTypeName(quest.quest_type)}</Fact>
                <Fact label="Rewards" warn={rewards.length === 0}>
                    {rewards.length > 0 ? rewards.map(rewardText).join(", ") : "None set"}
                </Fact>
                <Fact label="Death limit">{deathLimits.length > 0 ? Math.min(...deathLimits) : "None"}</Fact>
                <Fact label="Created by">{quest.created_by?.username ?? "Unknown"}</Fact>
            </dl>

            <div className="flex flex-col gap-1.5 border-t pt-3">
                <h3 className="text-xs text-muted-foreground">
                    Objectives <span className="tabular-nums">{objectives.length}</span>
                </h3>
                {objectives.length === 0 ? (
                    <p className="text-[13px] text-amber-800 dark:text-amber-300">None yet.</p>
                ) : (
                    <ol className="flex flex-col gap-1">
                        {objectives.slice(0, OBJECTIVES_SHOWN).map((objective, index) => (
                            <li key={objective.objective_id} className="flex gap-2 text-[13px]" title={objective.description}>
                                <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground">{index + 1}</span>
                                <span className="min-w-0 truncate">{objectiveShortLabel(objective)}</span>
                                {objective.customizations.timer && (
                                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                        {formatDuration(objective.customizations.timer.seconds)}
                                    </span>
                                )}
                            </li>
                        ))}
                        {hidden > 0 && <li className="pl-6 text-xs text-muted-foreground">+{hidden} more</li>}
                    </ol>
                )}
            </div>

            {quest.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 border-t pt-3">
                    {quest.tags.map((tag) => (
                        <span key={tag} className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                            {tag}
                        </span>
                    ))}
                </div>
            )}

            <Button variant="outline" size="sm" className="mt-1 w-full" onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                <PencilSimpleIcon />
                Edit quest
            </Button>
        </aside>
    );
}

export { QuestDetails };
