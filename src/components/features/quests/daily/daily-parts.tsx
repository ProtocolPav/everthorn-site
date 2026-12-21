import { Fragment } from "react";
import { SkullIcon, StackIcon, TimerIcon } from "@phosphor-icons/react";
import { Tag } from "@/components/admin/tag.tsx";
import { ItemTextureIcon } from "@/components/common/item-texture-icon.tsx";
import { NugIcon } from "@/components/common/nug-icon.tsx";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { getTargetLabel } from "@/components/features/quests/daily/lib/daily-quests.ts";
import { cn } from "@/lib/utils.ts";
import type { ObjectiveOut, QuestOut } from "@/api/nexuscore/model";

const VERB: Record<ObjectiveOut["objective_type"], string> = {
    kill: "Kill",
    mine: "Mine",
    visit: "Visit",
    scriptevent: "Do",
};

/** A date or time in UTC, the clock dailies run on. */
function formatUtc(date: Date | string, options: Intl.DateTimeFormatOptions): string {
    return new Date(date).toLocaleString("en-GB", { ...options, timeZone: "UTC" });
}

/**
 * What a daily asks, in one muted sentence with the counts in bold:
 * "Kill 12 Pillager then 1 Ravager", "Mine any 2 of Oak Log, Birch Log".
 */
function DailyObjectiveText({ objective, className }: { objective: ObjectiveOut; className?: string }) {
    if (objective.display) return <span className={cn("text-muted-foreground", className)}>{objective.display}</span>;
    const anyOf = objective.logic === "or" && objective.targets.length > 1;
    const joiner = objective.logic === "sequential" ? " then " : anyOf ? ", " : " and ";
    return (
        <span className={cn("text-muted-foreground", className)}>
            {VERB[objective.objective_type]}{" "}
            {anyOf && (
                <>
                    any <b className="font-bold text-foreground">{objective.target_count ?? 1}</b> of{" "}
                </>
            )}
            {objective.targets.map((target, index) => (
                <Fragment key={target.target_uuid ?? index}>
                    {index > 0 && joiner}
                    {!anyOf && target.target_type !== "visit" && <b className="font-bold text-foreground">{target.count} </b>}
                    {getTargetLabel(target)}
                </Fragment>
            ))}
        </span>
    );
}

/** Every reward on the quest, as small chips: nugs, then items with their icons. */
function DailyRewards({ quest, className }: { quest: QuestOut; className?: string }) {
    const rewards = quest.objectives.flatMap((objective) => objective.rewards);
    const nugs = rewards.reduce((sum, reward) => sum + (reward.balance ?? 0), 0);
    const items = rewards.filter((reward) => reward.balance == null);
    if (nugs === 0 && items.length === 0) return <Tag tone="amber">No rewards</Tag>;
    return (
        <span className={cn("flex flex-wrap items-center gap-1", className)}>
            {nugs > 0 && (
                <Tag icon={<NugIcon />} className="tabular-nums [&_svg]:opacity-100">
                    {nugs.toLocaleString()}
                </Tag>
            )}
            {items.map((reward) => (
                <Tag key={reward.reward_id} title={reward.display_name ?? undefined}>
                    <ItemTextureIcon item={reward.item} size={14} alt="" />
                    {reward.display_name || formatNamespacedId(reward.item ?? "item")}
                    {(reward.count ?? 1) > 1 && <span className="tabular-nums text-muted-foreground">×{reward.count}</span>}
                </Tag>
            ))}
        </span>
    );
}

/** The rules that make a daily harder: a timer and a death limit. */
function DailyRules({ quest }: { quest: QuestOut }) {
    const timer = quest.objectives.find((objective) => objective.customizations.timer)?.customizations.timer;
    const deaths = quest.objectives.find((objective) => objective.customizations.maximum_deaths)?.customizations.maximum_deaths;
    return (
        <>
            {timer && <Tag icon={<TimerIcon />}>Timer {formatShortDuration(timer.seconds)}</Tag>}
            {deaths && <Tag icon={<SkullIcon />}>Death limit {deaths.deaths}</Tag>}
        </>
    );
}

/** The template a day was rolled from. Hidden when the API doesn't say (yesterday's daily, deleted templates). */
function TemplateName({ name, className }: { name: string | null | undefined; className?: string }) {
    if (name === null) return null;
    return (
        <span className={cn("inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground", className)}>
            <StackIcon className="size-3.5 shrink-0" />
            <span className="truncate">{name ?? "…"}</span>
        </span>
    );
}

export { DailyObjectiveText, DailyRewards, DailyRules, TemplateName, formatUtc };
