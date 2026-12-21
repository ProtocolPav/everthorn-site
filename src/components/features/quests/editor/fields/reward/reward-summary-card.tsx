import type { ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";
import type { RewardUsageOut } from "@/api/nexuscore/model";
import { RewardUsageBars } from "@/components/features/quests/editor/fields/reward/reward-usage-bars.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { REWARD_HEAT_STYLES } from "@/components/features/quests/editor/fields/reward/reward-heat.ts";
import { getRewardHeat } from "@/components/features/quests/lib/reward-statistics.ts";
import { cn } from "@/lib/utils.ts";

interface RewardSummaryCardProps {
    /** Icon, count badge and name */
    title: ReactNode;
    /** Accessible name for the open button, e.g. "Edit Diamond reward" */
    label: string;
    hint: string;
    hasErrors?: boolean;
    /** Usage history; omit while loading or when there is no item yet */
    usage?: RewardUsageOut;
    showUsage: boolean;
    onOpen: () => void;
    onRemove: () => void;
}

/** A reward on an objective. Opens the reward dialog to edit it and shows how often it was given out lately. */
function RewardSummaryCard({ title, label, hint, hasErrors, usage, showUsage, onOpen, onRemove }: RewardSummaryCardProps) {
    const heat = getRewardHeat(usage);

    return (
        <Card
            data-slot="reward-summary-card"
            className={cn(
                "group/reward relative min-w-40 gap-0 rounded-lg p-0 text-sm transition-colors hover:bg-background/40",
                hasErrors && "border-destructive",
            )}
        >
            <CardContent className="flex flex-col gap-1 p-2">
                <div className="flex items-start justify-between gap-2">
                    <button
                        type="button"
                        aria-label={label}
                        onClick={onOpen}
                        className="flex min-w-0 items-center gap-1.5 text-left font-medium text-foreground outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                        {title}
                    </button>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        type="button"
                        aria-label="Remove reward"
                        className="relative z-10 text-muted-foreground hover:text-destructive"
                        onClick={onRemove}
                    >
                        <XIcon size={14} />
                    </Button>
                </div>

                <div className="text-hint">{hint}</div>

                {showUsage && (
                    <div className="flex items-center gap-1.5 border-t border-dashed pt-1 text-xs text-muted-foreground">
                        {usage && heat !== "never" ? (
                            <>
                                {usage.weekly.length > 0 && (
                                    <RewardUsageBars
                                        weekly={usage.weekly}
                                        heat={heat}
                                        className="h-3 w-12"
                                        label={`Given per week, last ${usage.weekly.length} weeks`}
                                    />
                                )}
                                <span>
                                    <b className={cn("font-bold", REWARD_HEAT_STYLES[heat].text)}>
                                        {usage.recent_amount.toLocaleString()}
                                    </b>{" "}
                                    in 30d · {usage.total_amount.toLocaleString()} total
                                </span>
                            </>
                        ) : (
                            <span>Never given out before</span>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export { RewardSummaryCard };
