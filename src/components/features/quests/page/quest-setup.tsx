import { formatDate, formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { formatDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { ObjectiveOut, QuestOut, RewardOut } from "@/api/nexuscore/model";

interface SetupLine {
    text: string;
    warn?: boolean;
}

function rewardText(reward: RewardOut): string {
    if (reward.balance != null) return `${reward.balance.toLocaleString()} nugs`;
    const name = reward.display_name || reward.item || "Item";
    return reward.count && reward.count > 1 ? `${reward.count} × ${name}` : name;
}

function objectiveText(objective: ObjectiveOut, index: number): string {
    const timer = objective.customizations.timer;
    return `${index + 1}. ${objective.description}${timer ? `, ${formatDuration(timer.seconds)} timer` : ""}`;
}

function ruleLines(objectives: ObjectiveOut[]): SetupLine[] {
    const lines = new Set<string>();
    for (const objective of objectives) {
        const { maximum_deaths, mainhand, natural_block } = objective.customizations;
        if (maximum_deaths) lines.add(`Up to ${maximum_deaths.deaths} deaths${maximum_deaths.fail ? ", then the quest fails" : ""}`);
        if (mainhand) lines.add(`Must hold ${mainhand.item}`);
        if (natural_block) lines.add("Natural blocks only");
    }
    return lines.size > 0 ? [...lines].map((text) => ({ text })) : [{ text: "No extra rules" }];
}

/** How the quest is set up, with a shortcut into the editor next to each part. */
function QuestSetup({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const objectives = [...quest.objectives].sort((a, b) => a.order_index - b.order_index);
    const rewards = objectives.flatMap((objective) => objective.rewards);

    const sections: { title: string; lines: SetupLine[] }[] = [
        {
            title: "Dates",
            lines: [{ text: `${formatDate(new Date(quest.start_time), "MMM d, yyyy p")} to ${formatDate(new Date(quest.end_time), "MMM d, yyyy p")}` }],
        },
        {
            title: "Objectives",
            lines: objectives.length > 0 ? objectives.map((objective, index) => ({ text: objectiveText(objective, index) })) : [{ text: "None yet", warn: true }],
        },
        {
            title: "Rewards",
            lines: rewards.length > 0 ? rewards.map((reward) => ({ text: rewardText(reward) })) : [{ text: "None set. Players get nothing for finishing.", warn: true }],
        },
        { title: "Rules", lines: ruleLines(objectives) },
        { title: "Tags", lines: [{ text: quest.tags.length > 0 ? quest.tags.join(", ") : "No tags" }] },
    ];

    return (
        <aside aria-labelledby="quest-setup-heading" data-slot="quest-setup" className="rounded-xl border bg-card">
            <div className="px-5 pb-3 pt-4">
                <h2 id="quest-setup-heading" className="font-bold">Setup</h2>
                <p className="text-xs text-muted-foreground">Edit opens the quest editor.</p>
            </div>
            {sections.map((section) => (
                <div key={section.title} className="flex justify-between gap-3 border-t px-5 py-3">
                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold">{section.title}</h3>
                        {section.lines.map((line, index) => (
                            <p
                                key={index}
                                className={cn("mt-0.5 text-sm leading-snug text-muted-foreground", line.warn && "text-amber-800 dark:text-amber-300")}
                            >
                                {line.text}
                            </p>
                        ))}
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-primary"
                        aria-label={`Edit ${section.title.toLowerCase()}`}
                        onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}
                    >
                        Edit
                    </Button>
                </div>
            ))}
            <p className="border-t px-5 py-3 text-xs text-muted-foreground">
                Created by {quest.created_by?.username ?? "unknown"}
                {quest.last_edited_at && <>, edited {formatDistanceToNow(new Date(quest.last_edited_at), { addSuffix: true })}</>}.
            </p>
        </aside>
    );
}

export { QuestSetup };
