import { useState } from "react";
import { CoinsIcon, GiftIcon, MinusIcon, PlusIcon, WarningIcon } from "@phosphor-icons/react";
import { VirtualizedCombobox } from "@/components/common/virtualized-combobox.tsx";
import { NugsComparison } from "@/components/features/quests/fields/reward/nugs-comparison.tsx";
import { RewardHistoryPanel } from "@/components/features/quests/fields/reward/reward-history-panel.tsx";
import { RewardItemPreview } from "@/components/features/quests/fields/reward/reward-item-preview.tsx";
import { RewardMetadataEditor } from "@/components/features/quests/fields/reward/reward-metadata-editor.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { MINECRAFT_ITEM_OPTIONS, formatNamespacedId } from "@/config/minecraft-options.ts";
import { REWARD_HEAT_STYLES } from "@/config/quests/reward-heat.ts";
import { REWARD_OPTIONS_MAP } from "@/config/quests/reward-options.ts";
import { useRewardStatistics } from "@/hooks/use-reward-statistics.ts";
import { getItemTexture } from "@/lib/item-textures.ts";
import { NUGS_USUAL_MAX, NUGS_USUAL_MIN, REWARD_STATISTICS_PARAMS, findQuietItems, getRewardHeat } from "@/lib/reward-statistics.ts";
import type { RewardFormValues } from "@/lib/schemas/quest-form.tsx";
import { cn } from "@/lib/utils.ts";

const COUNT_PRESETS = [1, 8, 16, 32, 64];
const COUNT_MAX = 64;
const NUGS_PRESETS = Array.from({ length: NUGS_USUAL_MAX - NUGS_USUAL_MIN + 1 }, (_, i) => NUGS_USUAL_MIN + i);

type RewardKind = "item" | "balance";

interface RewardDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "add" | "edit";
    /** The reward to edit, or the starting values for a new one */
    initial?: RewardFormValues;
    /** Add mode: whether this objective can still take a Nugs reward (one per objective) */
    canAddNugs?: boolean;
    /** Shown in the header so admins know which objective they are editing */
    objectiveLabel?: string;
    /** The quest's type, to compare Nugs with similar quests */
    questType?: string;
    /** Nugs paid by the quest's other rewards, not counting this one */
    otherQuestNugs?: number;
    objectiveCount?: number;
    /** A short note on the objective's other rewards, shown in the footer */
    footerNote?: string;
    onSave: (reward: RewardFormValues) => void;
    onRemove?: () => void;
}

/** Add or edit a quest reward: an item or Nugs, with what the player gets and how often it was given out. */
function RewardDialog({ open, onOpenChange, ...props }: RewardDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent showCloseButton={false} className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
                {/* Mounted only while open, so every open starts from `initial` */}
                <RewardDialogBody {...props} onClose={() => onOpenChange(false)} />
            </DialogContent>
        </Dialog>
    );
}

interface RewardDialogBodyProps extends Omit<RewardDialogProps, "open" | "onOpenChange"> {
    onClose: () => void;
}

function RewardDialogBody({
    mode,
    initial,
    canAddNugs = true,
    objectiveLabel,
    questType,
    otherQuestNugs = 0,
    objectiveCount = 1,
    footerNote,
    onSave,
    onRemove,
    onClose,
}: RewardDialogBodyProps) {
    const startKind: RewardKind = initial?.isBalance ? "balance" : "item";
    const [kind, setKind] = useState<RewardKind>(startKind);
    const [itemDraft, setItemDraft] = useState<RewardFormValues>(
        startKind === "item" && initial ? structuredClone(initial) : { ...REWARD_OPTIONS_MAP.item.defaultValue },
    );
    const [nugsText, setNugsText] = useState<string>(
        startKind === "balance" && initial?.balance != null ? String(initial.balance) : "3",
    );
    const [attempted, setAttempted] = useState(false);

    const statistics = useRewardStatistics();

    const nugs = /^\d+$/.test(nugsText.trim()) ? Number(nugsText.trim()) : null;
    const itemErrors = {
        item: !itemDraft.item ? "Pick an item" : null,
        count: itemDraft.count == null || !Number.isInteger(itemDraft.count) || itemDraft.count < 1 || itemDraft.count > COUNT_MAX
            ? `Set a count from 1 to ${COUNT_MAX}`
            : null,
    };
    const nugsError = nugs == null || nugs < 1 ? "Enter a whole number of 1 or more" : null;
    const valid = kind === "item" ? !itemErrors.item && !itemErrors.count : !nugsError;

    function save() {
        setAttempted(true);
        if (!valid) return;

        if (kind === "item") {
            onSave({ ...itemDraft, balance: null, isBalance: false });
        } else {
            onSave({ ...REWARD_OPTIONS_MAP.balance.defaultValue, balance: nugs, isBalance: true });
        }
        onClose();
    }

    function remove() {
        onRemove?.();
        onClose();
    }

    const title = mode === "add" ? "Add reward" : "Edit reward";

    return (
        <form
            className="flex max-h-[min(90vh,52rem)] flex-col"
            onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                save();
            }}
        >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3">
                <DialogTitle className="text-base">{title}</DialogTitle>
                {mode === "add" ? (
                    <ToggleGroup
                        type="single"
                        variant="outline"
                        size="sm"
                        value={kind}
                        onValueChange={(value) => {
                            if (value) {
                                setKind(value as RewardKind);
                                setAttempted(false);
                            }
                        }}
                        aria-label="Reward type"
                    >
                        <ToggleGroupItem value="item" className="gap-1.5 px-3">
                            <GiftIcon size={14} weight="fill" />
                            Item
                        </ToggleGroupItem>
                        <ToggleGroupItem
                            value="balance"
                            className="gap-1.5 px-3"
                            disabled={!canAddNugs}
                            title={canAddNugs ? undefined : "This objective already gives Nugs"}
                        >
                            <CoinsIcon size={14} weight="fill" className="text-gold" />
                            Nugs
                        </ToggleGroupItem>
                    </ToggleGroup>
                ) : (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {kind === "item" ? "Item" : "Nugs"}
                    </span>
                )}
                <span className="flex-1" />
                {objectiveLabel && (
                    <DialogDescription className="max-w-72 truncate text-xs" title={objectiveLabel}>
                        {objectiveLabel}
                    </DialogDescription>
                )}
            </div>

            <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_18rem]">
                {kind === "item" ? (
                    <ItemRewardForm
                        draft={itemDraft}
                        onChange={setItemDraft}
                        errors={attempted ? itemErrors : { item: null, count: null }}
                        statistics={statistics}
                    />
                ) : (
                    <NugsRewardForm
                        text={nugsText}
                        amount={nugs}
                        onTextChange={setNugsText}
                        error={attempted ? nugsError : null}
                        statistics={statistics}
                        questType={questType}
                        questTotal={otherQuestNugs + (nugs ?? 0)}
                        objectiveCount={objectiveCount}
                    />
                )}

                <div className="flex flex-col gap-3.5 border-t bg-muted/30 p-4 md:border-t-0 md:border-l">
                    {kind === "item" ? (
                        <>
                            <RewardItemPreview
                                item={itemDraft.item}
                                count={itemDraft.count}
                                displayName={itemDraft.display_name}
                                metadata={itemDraft.item_metadata}
                            />
                            <RewardHistoryPanel
                                kind="item"
                                usage={statistics.usageFor(itemDraft.item)}
                                itemName={itemDraft.item ? formatNamespacedId(itemDraft.item) : null}
                                isLoading={statistics.isLoading}
                                isError={statistics.isError}
                            />
                        </>
                    ) : (
                        <>
                            <div className="flex flex-col gap-1.5">
                                <span className="text-xs text-muted-foreground">What the player sees</span>
                                <div className="rounded-sm bg-black/80 px-2.5 py-2 font-mono text-xs leading-normal text-white">
                                    <span className="text-[#55FF55]">Objective complete!</span>
                                    <br />
                                    <span className="text-[#FFAA00]">+{nugs ?? "?"} Nugs</span>
                                </div>
                            </div>
                            <RewardHistoryPanel
                                kind="balance"
                                usage={statistics.usageFor(null)}
                                isLoading={statistics.isLoading}
                                isError={statistics.isError}
                            />
                        </>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
                {mode === "edit" && onRemove ? (
                    <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={remove}>
                        Remove reward
                    </Button>
                ) : (
                    footerNote && <span className="text-xs text-muted-foreground">{footerNote}</span>
                )}
                <span className="flex-1" />
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button type="submit" size="sm">
                    {mode === "add" ? "Add reward" : "Save reward"}
                </Button>
            </div>
        </form>
    );
}

type Statistics = ReturnType<typeof useRewardStatistics>;

interface ItemRewardFormProps {
    draft: RewardFormValues;
    onChange: (draft: RewardFormValues) => void;
    errors: { item: string | null; count: string | null };
    statistics: Statistics;
}

function ItemRewardForm({ draft, onChange, errors, statistics }: ItemRewardFormProps) {
    const heat = draft.item ? getRewardHeat(statistics.usageFor(draft.item)) : null;
    const quietItems = findQuietItems(statistics.stats, draft.item);
    const count = draft.count ?? 1;

    function setCount(next: number | null) {
        onChange({ ...draft, count: next });
    }

    return (
        <div className="flex flex-col gap-4 p-4">
            <Field>
                <div className="flex items-center justify-between gap-2">
                    <FieldLabel className="text-xs text-muted-foreground">Item</FieldLabel>
                    {heat && !statistics.isLoading && (
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", REWARD_HEAT_STYLES[heat].badge)}>
                            {REWARD_HEAT_STYLES[heat].label}
                        </span>
                    )}
                </div>
                <VirtualizedCombobox
                    value={draft.item ?? ""}
                    onValueChange={(item) => onChange({ ...draft, item })}
                    options={MINECRAFT_ITEM_OPTIONS}
                    placeholder="Select item..."
                    searchPlaceholder="Search items..."
                    allowCustom={true}
                    className={cn(errors.item && "ring-2 ring-destructive")}
                />
                {errors.item && <FieldError>{errors.item}</FieldError>}

                {quietItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="mr-0.5 text-xs text-muted-foreground">Given out less lately:</span>
                        {quietItems.map((usage) => {
                            const texture = getItemTexture(usage.item);
                            return (
                                <Button
                                    key={usage.item}
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    className="rounded-full border-lapis/30 bg-lapis-soft text-lapis-ink hover:bg-lapis-soft/80"
                                    onClick={() => onChange({ ...draft, item: usage.item })}
                                >
                                    {texture && <img src={texture} alt="" className="size-3.5 pixelated" />}
                                    {formatNamespacedId(usage.item ?? "")}
                                </Button>
                            );
                        })}
                    </div>
                )}
            </Field>

            <Field>
                <FieldLabel htmlFor="reward-count" className="text-xs text-muted-foreground">Count</FieldLabel>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center rounded-md border bg-background">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Decrease count"
                            disabled={count <= 1}
                            onClick={() => setCount(Math.max(1, count - 1))}
                        >
                            <MinusIcon />
                        </Button>
                        <Input
                            id="reward-count"
                            type="number"
                            min={1}
                            max={COUNT_MAX}
                            aria-invalid={errors.count != null}
                            className="h-9 w-14 border-0 text-center font-semibold shadow-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                            value={draft.count ?? ""}
                            onChange={(e) => setCount(e.target.value === "" ? null : Number(e.target.value))}
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Increase count"
                            disabled={count >= COUNT_MAX}
                            onClick={() => setCount(Math.min(COUNT_MAX, count + 1))}
                        >
                            <PlusIcon />
                        </Button>
                    </div>
                    <div className="flex gap-1" role="group" aria-label="Common counts">
                        {COUNT_PRESETS.map((preset) => (
                            <Button
                                key={preset}
                                type="button"
                                variant={draft.count === preset ? "secondary" : "ghost"}
                                size="sm"
                                aria-pressed={draft.count === preset}
                                className="min-w-10 tabular-nums"
                                onClick={() => setCount(preset)}
                            >
                                {preset}
                            </Button>
                        ))}
                    </div>
                </div>
                {errors.count && <FieldError>{errors.count}</FieldError>}
            </Field>

            <Field>
                <FieldLabel htmlFor="reward-label" className="text-xs text-muted-foreground">
                    Quest list label <span className="font-normal text-muted-foreground/70">(optional)</span>
                </FieldLabel>
                <Input
                    id="reward-label"
                    value={draft.display_name ?? ""}
                    placeholder={draft.item ? formatNamespacedId(draft.item) : "Shown instead of the item name"}
                    onChange={(e) => onChange({ ...draft, display_name: e.target.value === "" ? null : e.target.value })}
                />
                <FieldDescription className="text-[11px]">
                    Only changes how the reward is listed in the quest UI. To rename the item itself in-game, add Name metadata.
                </FieldDescription>
            </Field>

            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Item metadata</span>
                    {draft.item_metadata.length > 0 && (
                        <span className="text-[11px] text-muted-foreground/70">{draft.item_metadata.length} added</span>
                    )}
                    <span className="h-px flex-1 bg-border" />
                </div>
                <RewardMetadataEditor
                    value={draft.item_metadata}
                    onChange={(item_metadata) => onChange({ ...draft, item_metadata: item_metadata as RewardFormValues["item_metadata"] })}
                />
            </div>
        </div>
    );
}

interface NugsRewardFormProps {
    text: string;
    amount: number | null;
    onTextChange: (text: string) => void;
    error: string | null;
    statistics: Statistics;
    questType?: string;
    questTotal: number;
    objectiveCount: number;
}

function NugsRewardForm({ text, amount, onTextChange, error, statistics, questType, questTotal, objectiveCount }: NugsRewardFormProps) {
    const distribution = statistics.stats?.balance_distribution;
    const typical = distribution?.by_quest_type.find((entry) => entry.quest_type === questType);
    const aboveUsual = amount != null && amount > NUGS_USUAL_MAX;

    function step(delta: number) {
        onTextChange(String(Math.max(1, (amount ?? (delta > 0 ? 0 : 2)) + delta)));
    }

    return (
        <div className="flex flex-col gap-5 p-4">
            <Field>
                <FieldLabel htmlFor="reward-nugs" className="text-xs text-muted-foreground">Amount</FieldLabel>
                <div
                    className={cn(
                        "flex items-center gap-2 rounded-xl border bg-background p-1.5",
                        error || aboveUsual ? "border-orange-500/60" : "border-gold/50",
                    )}
                >
                    <Button type="button" variant="secondary" size="icon-lg" aria-label="One less Nug" onClick={() => step(-1)}>
                        <MinusIcon />
                    </Button>
                    <Input
                        id="reward-nugs"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        autoFocus
                        aria-invalid={error != null}
                        className="h-12 w-24 border-0 bg-transparent text-center text-4xl font-black tracking-tight text-gold-ink shadow-none focus-visible:ring-0 md:text-4xl dark:bg-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        value={text}
                        onChange={(e) => onTextChange(e.target.value)}
                    />
                    <Button type="button" variant="secondary" size="icon-lg" aria-label="One more Nug" onClick={() => step(1)}>
                        <PlusIcon />
                    </Button>
                    <span className="pl-1 text-lg font-bold text-gold">Nugs</span>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Usual amounts">
                    {NUGS_PRESETS.map((preset) => (
                        <Button
                            key={preset}
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-pressed={amount === preset}
                            className={cn("w-11 tabular-nums", amount === preset && "border-gold/60 bg-gold/15 text-gold-ink")}
                            onClick={() => onTextChange(String(preset))}
                        >
                            {preset}
                        </Button>
                    ))}
                </div>
                {error && <FieldError>{error}</FieldError>}
                {!error && aboveUsual && (
                    <div className="flex gap-2 rounded-md border border-orange-500/35 bg-orange-500/10 px-2.5 py-2 text-xs leading-relaxed text-orange-800 dark:text-orange-300">
                        <WarningIcon size={14} className="mt-0.5 shrink-0" />
                        {amount} Nugs is above the usual {NUGS_USUAL_MIN} to {NUGS_USUAL_MAX} range. Nugs are scarce, so make sure this objective earns it.
                    </div>
                )}
            </Field>

            <NugsComparison amount={amount} distribution={distribution} />

            <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-muted/60 p-3">
                    <div className="text-[11px] text-muted-foreground">This quest pays in total</div>
                    <div className="mt-0.5 text-xl font-extrabold tabular-nums">
                        {questTotal} <span className="text-sm text-gold">Nugs</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                        across {objectiveCount} objective{objectiveCount === 1 ? "" : "s"}
                    </div>
                </div>
                {typical && (
                    <div className="rounded-lg bg-muted/60 p-3">
                        <div className="text-[11px] text-muted-foreground">Typical {questType} quest pays</div>
                        <div className="mt-0.5 text-xl font-extrabold tabular-nums">
                            {Number.isInteger(typical.median_total) ? typical.median_total : typical.median_total.toFixed(1)}{" "}
                            <span className="text-sm text-gold">Nugs</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                            median of {typical.quests} quest{typical.quests === 1 ? "" : "s"}, last {REWARD_STATISTICS_PARAMS.distribution_days} days
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export { RewardDialog };
