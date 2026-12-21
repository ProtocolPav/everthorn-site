import { cn } from "@/lib/utils.ts";

import { McPanel } from "./mc-panel.tsx";

interface McTooltipProps extends React.ComponentProps<"div"> {
    title: string;
    /** Extra lines under the name, in grey. */
    lines?: string[];
    /** Name colour; enchanted items are aqua, rare ones yellow. */
    tone?: "common" | "uncommon" | "rare" | "epic" | "enchanted";
}

const TONES = {
    common: "text-white",
    uncommon: "text-[#FFFF55]",
    rare: "text-[#55FFFF]",
    epic: "text-[#FF55FF]",
    enchanted: "text-[#55FFFF]",
} as const;

/** The dark, purple-edged item tooltip from inventories. */
function McTooltip({ title, lines = [], tone = "common", className, children, ...props }: McTooltipProps) {
    return (
        <McPanel variant="tooltip" scale={2} className={cn("px-2 py-1 font-minecraft-seven", className)} {...props}>
            <div className={cn("text-[15px] leading-snug", TONES[tone])}>{title}</div>
            {lines.map((line, index) => (
                <div key={index} className="text-[13px] leading-snug text-[#AAAAAA]">
                    {line}
                </div>
            ))}
            {children}
        </McPanel>
    );
}

export { McTooltip };
