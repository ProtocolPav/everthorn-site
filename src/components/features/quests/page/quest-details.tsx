import {
    CrosshairIcon,
    HandIcon,
    LightningIcon,
    MapPinIcon,
    MapPinSimpleAreaIcon,
    PencilSimpleIcon,
    SkullIcon,
    SwordIcon,
    TimerIcon,
    TreeIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { ItemTextureIcon } from "@/components/common/item-texture-icon.tsx";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { NugIcon } from "@/components/common/nug-icon.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { objectiveShortLabel, sortedObjectives } from "@/components/features/quests/lib/quest-progress-edit.ts";
import { formatShortDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { ObjectiveOut, QuestOut, RewardOut } from "@/api/nexuscore/model";

type Target = ObjectiveOut["targets"][number];

const LOGIC_LABEL: Record<string, string> = {
    and: "All of these",
    or: "Any one of these",
    sequential: "These, in order",
};

function coordinates([x, y, z]: [number, number, number]): string {
    return `${x}, ${y}, ${z}`;
}

/** A Minecraft id as players read it, e.g. "minecraft:deepslate_gold_ore" as "Deepslate Gold Ore". */
function mcName(id: string | null | undefined): string {
    return id ? formatNamespacedId(id) : "Item";
}

/**
 * The block, mob or place an objective is about. Blocks use their texture from
 * minecraft-textures; mobs, places and events, which it has no pictures for, use icons.
 */
function TargetIcon({ target, size }: { target: Target | undefined; size: number }) {
    if (target?.target_type === "mine") return <ItemTextureIcon item={target.block} size={size} alt="" />;
    if (target?.target_type === "kill") return <SwordIcon size={size * 0.7} weight="fill" className="text-red-500" />;
    if (target?.target_type === "visit") return <MapPinIcon size={size * 0.7} weight="fill" className="text-sky-500" />;
    return <LightningIcon size={size * 0.7} weight="fill" className="text-violet-500" />;
}

function targetName(target: Target): string {
    if (target.target_type === "mine") return mcName(target.block);
    if (target.target_type === "kill") return mcName(target.entity);
    if (target.target_type === "visit") return target.helper_text || coordinates(target.coordinates);
    return target.script_id;
}

/** One block, mob, place or event inside an objective, with how many it takes. */
function TargetChip({ target }: { target: Target }) {
    const count = target.target_type === "visit" ? null : target.count;
    const title =
        target.target_type === "visit"
            ? `${targetName(target)} · ${coordinates(target.coordinates)}, within ${target.horizontal_radius} blocks${
                  target.seconds ? `, stay ${formatShortDuration(target.seconds)}` : ""
              }`
            : `${count} × ${targetName(target)}`;
    return (
        <span
            data-slot="target-chip"
            title={title}
            className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md bg-background/60 py-0.5 pr-2 pl-1 text-xs"
        >
            <span className="flex size-4 shrink-0 items-center justify-center">
                <TargetIcon target={target} size={16} />
            </span>
            {count !== null && count > 1 && <span className="tabular-nums text-muted-foreground">{count.toLocaleString()}</span>}
            <span className="truncate">{targetName(target)}</span>
        </span>
    );
}

/** A reward as the game would hand it over: nugs, or an item with its icon and count. */
function RewardChip({ reward }: { reward: RewardOut }) {
    if (reward.balance != null) {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-background/60 py-0.5 pr-2 pl-1 text-xs tabular-nums">
                <NugIcon className="size-4" />
                {reward.balance.toLocaleString()}
            </span>
        );
    }
    const name = reward.display_name || mcName(reward.item);
    const enchanted = reward.item_metadata.some((meta) => meta.metadata_type === "enchantment" || meta.metadata_type === "enchantment_random");
    return (
        <span
            title={`${reward.count ?? 1} × ${name}${enchanted ? " (enchanted)" : ""}`}
            className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md bg-background/60 py-0.5 pr-2 pl-1 text-xs"
        >
            <ItemTextureIcon item={reward.item} size={16} alt="" className={cn("shrink-0", enchanted && "drop-shadow-[0_0_3px_rgb(168_85_247/0.9)]")} />
            {(reward.count ?? 1) > 1 && <span className="tabular-nums text-muted-foreground">{reward.count}</span>}
            <span className={cn("truncate", reward.display_name && "italic")}>{name}</span>
        </span>
    );
}

/** The rules an objective adds: a timer, a death limit, an item to hold, a place to be. */
function ObjectiveRules({ objective }: { objective: ObjectiveOut }) {
    const { timer, maximum_deaths: deaths, mainhand, location, natural_block: natural, waypoint } = objective.customizations;
    const rules: React.ReactNode[] = [];
    if (timer) {
        rules.push(
            <Tag key="timer" tone={timer.fail ? "amber" : "grey"} icon={<TimerIcon />}>
                {formatShortDuration(timer.seconds)}
                {timer.fail ? " or fail" : " timer"}
            </Tag>,
        );
    }
    if (deaths) {
        rules.push(
            <Tag key="deaths" tone={deaths.fail ? "red" : "grey"} icon={<SkullIcon />}>
                {deaths.deaths === 0 ? "No deaths" : `${deaths.deaths} ${deaths.deaths === 1 ? "death" : "deaths"} max`}
            </Tag>,
        );
    }
    if (mainhand) {
        rules.push(
            <Tag key="mainhand" icon={<HandIcon />}>
                <ItemTextureIcon item={mainhand.item} size={14} alt="" />
                {mcName(mainhand.item)}
            </Tag>,
        );
    }
    if (location) {
        rules.push(
            <Tag key="location" icon={<MapPinSimpleAreaIcon />}>
                <span title={`Within ${location.horizontal_radius} blocks of ${coordinates(location.coordinates)}`}>
                    Near {coordinates(location.coordinates)}
                </span>
            </Tag>,
        );
    }
    if (natural) {
        rules.push(
            <Tag key="natural" icon={<TreeIcon />}>
                Natural blocks only
            </Tag>,
        );
    }
    if (waypoint && waypoint.waypoints.length > 0) {
        rules.push(
            <Tag key="waypoint" icon={<CrosshairIcon />}>
                {waypoint.waypoints.length} {waypoint.waypoints.length === 1 ? "waypoint" : "waypoints"}
            </Tag>,
        );
    }
    if (rules.length === 0) return null;
    return <div className="flex flex-wrap gap-1.5">{rules}</div>;
}

/** Most chips a target list shows before folding the rest into "+N more". */
const TARGETS_SHOWN = 6;

function ObjectiveCard({ objective, index }: { objective: ObjectiveOut; index: number }) {
    const [first] = objective.targets;
    const many = objective.targets.length > 1;
    const title = objective.display || objectiveShortLabel(objective);
    const hidden = objective.targets.length - TARGETS_SHOWN;

    return (
        <li data-slot="objective-card" className="flex flex-col gap-2.5 rounded-xl bg-row p-3">
            <div className="flex items-start gap-3">
                <span className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-background/60">
                    <TargetIcon target={first} size={24} />
                    <span className="absolute -top-1.5 -left-1.5 flex size-4 items-center justify-center rounded-full bg-muted text-[10px] font-bold tabular-nums">
                        {index + 1}
                    </span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm leading-5 font-bold text-balance">{title}</span>
                    {objective.description && objective.description !== title && (
                        <span className="line-clamp-2 text-xs leading-4 text-muted-foreground">{objective.description}</span>
                    )}
                </div>
            </div>

            {(many || first?.target_type === "visit") && (
                <div className="flex flex-col gap-1.5">
                    {many && (
                        <span className="text-[11px] text-muted-foreground">
                            {LOGIC_LABEL[objective.logic] ?? "All of these"}
                            {objective.target_count != null && objective.logic !== "or" && ` · ${objective.target_count} needed`}
                        </span>
                    )}
                    <div className="flex flex-wrap gap-1">
                        {objective.targets.slice(0, TARGETS_SHOWN).map((target, targetIndex) => (
                            <TargetChip key={target.target_uuid ?? targetIndex} target={target} />
                        ))}
                        {hidden > 0 && (
                            <span
                                className="inline-flex items-center rounded-md bg-background/60 px-2 py-0.5 text-xs text-muted-foreground"
                                title={objective.targets.slice(TARGETS_SHOWN).map(targetName).join(", ")}
                            >
                                +{hidden} more
                            </span>
                        )}
                    </div>
                </div>
            )}

            <ObjectiveRules objective={objective} />

            {objective.rewards.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 border-t border-background/60 pt-2.5">
                    <span className="mr-1 text-[11px] text-muted-foreground">Reward</span>
                    {objective.rewards.map((reward) => (
                        <RewardChip key={reward.reward_id} reward={reward} />
                    ))}
                </div>
            )}
        </li>
    );
}

function rewardSummary(rewards: RewardOut[]): React.ReactNode {
    const nugs = rewards.reduce((sum, reward) => sum + (reward.balance ?? 0), 0);
    const items = rewards.filter((reward) => reward.balance == null).reduce((sum, reward) => sum + (reward.count ?? 1), 0);
    if (nugs === 0 && items === 0) return <span className="text-amber-500">No rewards set</span>;
    return (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
            {nugs > 0 && (
                <>
                    <NugIcon className="size-3.5" />
                    {nugs.toLocaleString()}
                </>
            )}
            {nugs > 0 && items > 0 && <span>and</span>}
            {items > 0 && `${items} ${items === 1 ? "item" : "items"}`}
        </span>
    );
}

/** What players are asked to do and what they get, objective by objective. Changes go through the editor. */
function QuestDetails({ quest }: { quest: QuestOut }) {
    const { openEditor } = useQuestEditor();
    const objectives = sortedObjectives(quest);
    const rewards = objectives.flatMap((objective) => objective.rewards);

    return (
        <AdminCard data-slot="quest-details" className="gap-4 p-4">
            <AdminCardHeader
                className="p-0"
                title="How it plays"
                description={`${objectives.length} ${objectives.length === 1 ? "objective" : "objectives"}, one after another`}
            />

            {objectives.length === 0 ? (
                <p className="text-sm text-amber-500">No objectives yet.</p>
            ) : (
                <ol className="flex flex-col gap-2">
                    {objectives.map((objective, index) => (
                        <ObjectiveCard key={objective.objective_id} objective={objective} index={index} />
                    ))}
                </ol>
            )}

            <div className="flex items-center justify-between gap-3 rounded-xl bg-row px-3 py-2 text-xs">
                <span className="text-muted-foreground">Rewards in all</span>
                {rewardSummary(rewards)}
            </div>

            {quest.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {quest.tags.map((tag) => (
                        <Tag key={tag}>{tag}</Tag>
                    ))}
                </div>
            )}

            <Button variant="outline" size="sm" className="w-full" onClick={() => openEditor({ kind: "edit", questId: quest.quest_id })}>
                <PencilSimpleIcon />
                Edit quest
            </Button>
        </AdminCard>
    );
}

export { QuestDetails };
