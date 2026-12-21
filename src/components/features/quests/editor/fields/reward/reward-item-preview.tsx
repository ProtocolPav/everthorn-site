import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { cn } from "@/lib/utils.ts";
import type { RewardMetadata } from "@/components/features/quests/types";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function toRoman(level: number): string {
    return ROMAN[level] ?? String(level);
}

interface RewardItemPreviewProps {
    item: string | null | undefined;
    count: number | null | undefined;
    displayName: string | null | undefined;
    metadata: RewardMetadata[];
    className?: string;
}

/** The text the quest UI uses for an item reward. Matches the quest page's reward list. */
function questListText(name: string, count: number | null | undefined, displayName: string | null | undefined): string {
    const label = displayName || name;
    return count && count > 1 ? `${count} × ${label}` : label;
}

/** A Minecraft-style tooltip of the item the player receives, plus how the quest list names it. */
function RewardItemPreview({ item, count, displayName, metadata, className }: RewardItemPreviewProps) {
    const baseName = item ? formatNamespacedId(item) : null;
    const customName = metadata.find((m) => m.metadata_type === "name")?.item_name || null;

    return (
        <div data-slot="reward-item-preview" className={cn("flex flex-col gap-1.5", className)}>
            <span className="text-xs text-muted-foreground">What the player gets</span>

            {baseName ? (
                <div className="rounded-[3px] border-2 border-[#2A0F5C] bg-[#100010] px-2.5 py-2 font-mono text-[13px] leading-normal text-white">
                    <div className={cn(customName && "italic text-[#55FFFF]")}>
                        {customName || baseName}
                        {count != null && count > 1 && <span className="text-[#AAAAAA]"> ×{count}</span>}
                    </div>
                    {metadata.map((m, index) => {
                        switch (m.metadata_type) {
                            case "enchantment":
                                return m.enchantment_id ? (
                                    <div key={index} className="text-[#AAAAAA]">
                                        {formatNamespacedId(m.enchantment_id)} {toRoman(m.enchantment_level)}
                                    </div>
                                ) : null;
                            case "enchantment_random":
                                return (
                                    <div key={index} className="text-[#AAAAAA]">
                                        Random enchantments (levels {m.level_min}-{m.level_max}{m.treasure ? ", treasure" : ""})
                                    </div>
                                );
                            case "potion":
                                return m.potion_effect ? (
                                    <div key={index} className="text-[#5555FF]">
                                        {formatNamespacedId(m.potion_effect)}{m.potion_delivery ? ` (${m.potion_delivery})` : ""}
                                    </div>
                                ) : null;
                            case "lore":
                                return m.item_lore.filter(Boolean).map((line, lineIndex) => (
                                    <div key={`${index}-${lineIndex}`} className="italic text-[#AA00AA]">{line}</div>
                                ));
                            case "damage":
                                return (
                                    <div key={index} className="text-[11px] text-[#AAAAAA]">Worn: {m.damage_percentage}%</div>
                                );
                            default:
                                return null;
                        }
                    })}
                    {customName && <div className="text-[11px] text-[#555555]">{baseName}</div>}
                </div>
            ) : (
                <div className="rounded-md border border-dashed px-2.5 py-3 text-xs text-muted-foreground">
                    Pick an item to preview it.
                </div>
            )}

            {baseName && (
                <span className="text-[11px] text-muted-foreground">
                    Quest list shows: <span className="text-foreground">{questListText(baseName, count, displayName)}</span>
                </span>
            )}
        </div>
    );
}

export { RewardItemPreview };
