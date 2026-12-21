import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ScalesIcon, TrophyIcon } from "@phosphor-icons/react";
import { Switch } from "@/components/ui/switch.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { TemplateSummary } from "@/components/features/quests/daily/template-summary.tsx";
import { CUSTOMIZATIONS, type CustomizationId } from "@/components/features/quests/config/customization-options.ts";
import { OBJECTIVE_TYPES } from "@/components/features/quests/config/form-options.ts";
import {
    invalidateListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet,
    useUpdateDailyTemplateV1GuildsMeQuestsDailyTemplatesTemplateIdPatch,
} from "@/api/nexuscore/daily-quests/daily-quests.ts";
import { getSubmitErrorMessage } from "@/components/features/quests/lib/quest-orval-errors.ts";
import { cn } from "@/lib/utils.ts";
import type { DailyTemplateOut } from "@/api/nexuscore/model";

interface TemplateCardProps {
    template: DailyTemplateOut;
    /** This template's share of days among enabled templates (0–1). */
    share: number;
    /** Footer actions (preview, edit, delete). */
    actions?: ReactNode;
    /** Makes the name a link, e.g. to the editor. */
    renderName?: (name: string) => ReactNode;
}

const LOGIC_LABEL: Record<string, string> = { and: "all of", or: "any of", sequential: "in order" };

function customizationChips(template: DailyTemplateOut) {
    return Object.entries(template.customizations ?? {})
        .filter(([, option]) => option != null)
        .map(([id, option]) => ({
            id: id as CustomizationId,
            chance: (option as { chance: number }).chance,
        }));
}

/** One template in the pool: what it rolls, how often it comes up, and a switch to turn it off. */
export function TemplateCard({ template, share, actions, renderName }: TemplateCardProps) {
    const queryClient = useQueryClient();
    const update = useUpdateDailyTemplateV1GuildsMeQuestsDailyTemplatesTemplateIdPatch();
    const enabled = template.enabled ?? true;
    const type = OBJECTIVE_TYPES.find((option) => option.value === template.objective_type);
    const rewards = template.rewards ?? [];

    async function toggle(next: boolean) {
        try {
            await update.mutateAsync({ templateId: template.template_id, data: { enabled: next } });
            await invalidateListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet(queryClient);
            toast.success(`${template.name} turned ${next ? "on" : "off"}`);
        } catch (error) {
            toast.error(`Couldn't update ${template.name}`, { description: getSubmitErrorMessage(error) });
        }
    }

    return (
        <div
            data-slot="template-card"
            className={cn(
                "flex h-full flex-col gap-2.5 rounded-xl bg-row p-3 transition-opacity",
                !enabled && "opacity-60 hover:opacity-100",
            )}
        >
            <div className="flex items-center gap-1.5">
                <span className="min-w-0 truncate text-sm font-bold">{renderName ? renderName(template.name) : template.name}</span>
                <Tag>{type?.label ?? template.objective_type}</Tag>
                {template.targets.length > 1 && <Tag>{LOGIC_LABEL[template.logic ?? "and"] ?? template.logic}</Tag>}
                <span className="flex-1" />
                <Switch
                    checked={enabled}
                    disabled={update.isPending}
                    onCheckedChange={toggle}
                    aria-label={`Turn ${template.name} ${enabled ? "off" : "on"}`}
                />
            </div>

            <p className="truncate text-xs text-muted-foreground">“{template.title}”</p>
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                <TemplateSummary template={template} plain />
            </p>

            {customizationChips(template).length > 0 && (
                <div className="flex flex-wrap gap-1">
                    {customizationChips(template).map(({ id, chance }) => (
                        <Tag key={id}>
                            {CUSTOMIZATIONS[id]?.display ?? id}
                            <span className="tabular-nums text-muted-foreground">{Math.round(chance * 100)}%</span>
                        </Tag>
                    ))}
                </div>
            )}

            <div className="mt-auto flex items-center gap-2 text-xs">
                <ScalesIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">Weight</span>
                <span className="font-bold tabular-nums">{template.weight ?? 1}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-track" aria-hidden="true">
                    <span className="block h-full rounded-full bg-sky-500" style={{ width: `${share * 100}%` }} />
                </span>
                <span className="w-20 text-right tabular-nums text-muted-foreground">
                    {enabled ? `${Math.round(share * 100)}% of days` : "off"}
                </span>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-background/60 pt-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground" title="Rewards given per roll">
                    <TrophyIcon className="size-3.5" />
                    Gives {Math.min(template.reward_picks ?? 1, rewards.length)} of {rewards.length} rewards
                </span>
                <div className="flex shrink-0 items-center gap-0.5">{actions}</div>
            </div>
        </div>
    );
}
