import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { DamageMetadata } from "@/components/features/quests/editor/fields/reward/metadata/damage-metadata.tsx";
import { EnchantmentMetadata } from "@/components/features/quests/editor/fields/reward/metadata/enchantment-metadata.tsx";
import { LoreMetadata } from "@/components/features/quests/editor/fields/reward/metadata/lore-metadata.tsx";
import { NameMetadata } from "@/components/features/quests/editor/fields/reward/metadata/name-metadata.tsx";
import { PotionMetadata } from "@/components/features/quests/editor/fields/reward/metadata/potion-metadata.tsx";
import { RandomEnchantmentMetadata } from "@/components/features/quests/editor/fields/reward/metadata/random-enchantment-metadata.tsx";
import { Button } from "@/components/ui/button.tsx";
import { METADATA_OPTIONS, METADATA_OPTIONS_MAP } from "@/components/features/quests/config/reward-options.ts";
import { cn } from "@/lib/utils.ts";
import type { RewardMetadata } from "@/components/features/quests/types";

interface RewardMetadataEditorProps {
    value: RewardMetadata[];
    onChange: (value: RewardMetadata[]) => void;
    hasErrors?: boolean;
}

/** Item metadata edited in place: one row per added entry, then buttons for what can still be added. */
function RewardMetadataEditor({ value, onChange, hasErrors }: RewardMetadataEditorProps) {
    function add(metadataType: string) {
        const option = METADATA_OPTIONS_MAP[metadataType];
        if (!option) return;
        onChange([...value, structuredClone(option.defaultValue) as RewardMetadata]);
    }

    function remove(index: number) {
        onChange(value.filter((_, i) => i !== index));
    }

    function update(index: number, next: RewardMetadata) {
        onChange(value.map((m, i) => (i === index ? next : m)));
    }

    function renderField(index: number, metadata: RewardMetadata) {
        switch (metadata.metadata_type) {
            case "enchantment":
                return <EnchantmentMetadata value={metadata} onChange={(v) => update(index, v)} />;
            case "enchantment_random":
                return <RandomEnchantmentMetadata value={metadata} onChange={(v) => update(index, v)} />;
            case "lore":
                return <LoreMetadata value={metadata} onChange={(v) => update(index, v)} />;
            case "name":
                return <NameMetadata value={metadata} onChange={(v) => update(index, v)} />;
            case "potion":
                return <PotionMetadata value={metadata} onChange={(v) => update(index, v)} />;
            case "damage":
                return <DamageMetadata value={metadata} onChange={(v) => update(index, v)} />;
        }
    }

    const addable = METADATA_OPTIONS.filter(
        (option) => option.repeatable || !value.some((m) => m.metadata_type === option.metadata_type),
    );

    return (
        <div data-slot="reward-metadata-editor" className={cn("flex flex-col gap-2 rounded-lg", hasErrors && "ring-2 ring-destructive p-1.5")}>
            {value.map((metadata, index) => {
                const option = METADATA_OPTIONS_MAP[metadata.metadata_type];
                const Icon = option?.icon;
                return (
                    <div key={index} data-slot="reward-metadata-row" className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-2">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            {Icon && <Icon size={14} />}
                            {option?.display ?? metadata.metadata_type}
                            <span className="flex-1" />
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                type="button"
                                aria-label={`Remove ${option?.display ?? "metadata"}`}
                                className="text-muted-foreground hover:text-destructive"
                                onClick={() => remove(index)}
                            >
                                <XIcon />
                            </Button>
                        </div>
                        {renderField(index, metadata)}
                    </div>
                );
            })}

            <div className="flex flex-wrap gap-1.5">
                {addable.map((option) => {
                    const Icon = option.icon;
                    return (
                        <Button
                            key={option.metadata_type}
                            variant="outline"
                            size="sm"
                            type="button"
                            className="gap-1.5 border-dashed text-muted-foreground"
                            onClick={() => add(option.metadata_type)}
                        >
                            <PlusIcon size={12} />
                            <Icon size={14} />
                            {option.display}
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}

export { RewardMetadataEditor };
