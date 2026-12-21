import type { RewardHeat } from "@/components/features/quests/lib/reward-statistics.ts";

export interface RewardHeatStyle {
    label: string;
    /** Recent bars and dots */
    bar: string;
    /** Emphasised numbers */
    text: string;
    /** History panel surface */
    panel: string;
    /** Small pill */
    badge: string;
}

export const REWARD_HEAT_STYLES: Record<RewardHeat, RewardHeatStyle> = {
    hot: {
        label: "Hot",
        bar: "bg-orange-600 dark:bg-orange-400",
        text: "text-orange-800 dark:text-orange-300",
        panel: "border-orange-500/35 bg-orange-500/10",
        badge: "bg-orange-600 text-white dark:bg-orange-400 dark:text-orange-950",
    },
    usual: {
        label: "Usual pace",
        bar: "bg-gold",
        text: "text-gold-ink",
        panel: "border-gold/35 bg-gold/10",
        badge: "bg-gold text-black",
    },
    quiet: {
        label: "Quiet",
        bar: "bg-lapis",
        text: "text-lapis-ink",
        panel: "border-lapis/30 bg-lapis-soft",
        badge: "bg-lapis text-white dark:text-black",
    },
    never: {
        label: "Never given",
        bar: "bg-muted-foreground/40",
        text: "text-foreground",
        panel: "border-dashed border-border bg-transparent",
        badge: "bg-muted text-muted-foreground",
    },
};
