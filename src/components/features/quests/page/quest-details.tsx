import { formatDate } from "date-fns";
import { PencilSimpleIcon, TimerIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { rowClasses, rowMeta, rowTitle } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { NugIcon } from "@/components/common/mc/nug-icon.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { questTypeLabel } from "@/components/features/quests/quest-type-tag.tsx";
import { objectiveShortLabel, sortedObjectives } from "@/lib/quest-progress-edit.ts";
import { pluralDays } from "@/lib/quest-board.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { QuestOut, RewardOut } from "@/api/nexuscore/model";

const OBJECTIVE_TYPE_LABEL: Record<string, string> = {
    mine: "Mine",
    kill: "Kill",
    visit: "Visit",
    scriptevent: "Script event",
};

function itemName(reward: RewardOut): string {
    const name = reward.display_name || reward.item?.replace(/^[a-z_]+:/, "").replace(/_/g, " ") || "Item";
    return reward.count && reward.count > 1 ? `${name} ×${reward.count}` : name;
}

function Fact({ label, children, warn = false }: { label: string; children: React.ReactNode; warn?: boolean }) {
    return (
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-3 py-1">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className={cn("min-w-0 truncate text-sm", warn && "text-amber-500")}>{children}</dd>
        </div>
    );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
    return <h3 className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{children}</h3>;
}

/** The quest at a glance: when it runs, what it asks, what it gives. Changes go through the editor. */
function QuestDetails({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const objectives = sortedObjectives(quest);
    const rewards = objectives.flatMap((objective) => objective.rewards);
    const nugs = rewards.reduce((sum, reward) => sum + (reward.balance ?? 0), 0);
    const items = rewards.filter((reward) => reward.balance == null);
    const start = new Date(quest.start_time);
    const end = new Date(quest.end_time);
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    const deathLimits = objectives
        .map((objective) => objective.customizations.maximum_deaths?.deaths)
        .filter((value): value is number => value != null);

    return (
        <AdminCard data-slot="quest-details" className="gap-4 p-4">
            <AdminCardHeader className="p-0" title="Quest details" description="What players are asked to do" />

            <dl>
                <Fact label="Runs">
                    {formatDate(start, "MMM d")} – {formatDate(end, "MMM d")} · {pluralDays(days)}
                </Fact>
                <Fact label="Type">{questTypeLabel(quest.quest_type)}</Fact>
                <Fact label="Death limit">{deathLimits.length > 0 ? `${Math.min(...deathLimits)} deaths` : "None"}</Fact>
                <Fact label="Created by">{quest.created_by?.username ?? "Unknown"}</Fact>
            </dl>

            <section className="flex flex-col gap-2">
                <SectionLabel>Objectives · in order</SectionLabel>
                {objectives.length === 0 ? (
                    <p className="text-sm text-amber-500">None yet.</p>
                ) : (
                    <ol className="flex flex-col gap-1.5">
                        {objectives.map((objective, index) => (
                            <li
                                key={objective.objective_id}
                                className={cn(rowClasses(false), "flex items-center gap-3 px-3 py-2")}
                                title={objective.description}
                            >
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-background text-xs tabular-nums text-muted-foreground">
                                    {index + 1}
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col">
                                    <span className={cn(rowTitle, "truncate text-sm")}>{objectiveShortLabel(objective)}</span>
                                    <span className={rowMeta}>{OBJECTIVE_TYPE_LABEL[objective.objective_type] ?? objective.objective_type}</span>
                                </span>
                                {objective.customizations.timer && (
                                    <Tag icon={<TimerIcon />}>{formatShortDuration(objective.customizations.timer.seconds)}</Tag>
                                )}
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            <section className="flex flex-col gap-2">
                <SectionLabel>Rewards</SectionLabel>
                {rewards.length === 0 ? (
                    <p className="text-sm text-amber-500">None set.</p>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {nugs > 0 && (
                            <Tag icon={<NugIcon />} className="[&_svg]:opacity-100">
                                {nugs.toLocaleString()}
                            </Tag>
                        )}
                        {items.map((reward) => (
                            <Tag key={reward.reward_id}>{itemName(reward)}</Tag>
                        ))}
                    </div>
                )}
            </section>

            {quest.tags.length > 0 && (
                <section className="flex flex-col gap-2">
                    <SectionLabel>Tags</SectionLabel>
                    <div className="flex flex-wrap gap-1.5">
                        {quest.tags.map((tag) => (
                            <Tag key={tag}>{tag}</Tag>
                        ))}
                    </div>
                </section>
            )}

            <Button variant="outline" size="sm" className="w-full" onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                <PencilSimpleIcon />
                Edit quest
            </Button>
        </AdminCard>
    );
}

export { QuestDetails };
