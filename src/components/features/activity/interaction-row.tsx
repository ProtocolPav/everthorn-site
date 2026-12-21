import { Link } from "@tanstack/react-router";
import { CodeIcon, CubeIcon, HammerIcon, HandTapIcon, MapTrifoldIcon, SkullIcon, SwordIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ItemTextureIcon } from "@/components/common/item-texture-icon.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { PlayerName, type AdminPlayer } from "@/components/admin/player-row.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { FilterThisButton } from "@/components/admin/filter-bar.tsx";
import type { Tone } from "@/components/admin/tone.ts";
import { dimensionLabel } from "@/lib/projects.ts";
import { KNOWN_DIMENSIONS } from "@/components/features/activity/lib/interaction-filters.ts";
import { cn } from "@/lib/utils.ts";

/** Each action's tag. Grey for the everyday ones; only deaths and script events stand out. */
const ACTION: Record<InteractionOut["type"], { label: string; icon: React.ReactNode; tone: Tone }> = {
    mine: { label: "Mine", icon: <HammerIcon />, tone: "grey" },
    place: { label: "Place", icon: <CubeIcon />, tone: "grey" },
    kill: { label: "Kill", icon: <SwordIcon />, tone: "grey" },
    use: { label: "Use", icon: <HandTapIcon />, tone: "grey" },
    die: { label: "Die", icon: <SkullIcon />, tone: "red" },
    scriptevent: { label: "Script event", icon: <CodeIcon />, tone: "violet" },
};

/**
 * The picture for what was acted on: the block or item from minecraft-textures,
 * or a Phosphor icon for mobs and script events, which the package doesn't draw.
 */
function ReferenceIcon({ interaction }: { interaction: InteractionOut }) {
    const box = "flex size-8 shrink-0 items-center justify-center rounded-md bg-background/60 [&_svg]:size-4";
    if (interaction.type === "kill") return <span className={cn(box, "text-muted-foreground")}><SwordIcon /></span>;
    if (interaction.type === "die") return <span className={cn(box, "text-red-400")}><SkullIcon /></span>;
    if (interaction.type === "scriptevent") return <span className={cn(box, "text-violet-400")}><CodeIcon /></span>;
    return (
        <span className={box}>
            <ItemTextureIcon item={interaction.reference} size={20} />
        </span>
    );
}

/** Player · Action · Block, mob or event · Held item · Where · Time. Shared by the header and the rows. */
const INTERACTION_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 @4xl:grid-cols-[minmax(0,1.3fr)_7.5rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_4.5rem] @4xl:items-center";

/** Column headings for the rows below. Hidden on narrow screens, where rows stack. */
function InteractionHeader() {
    return (
        <div className={cn(INTERACTION_GRID, "hidden px-3 text-xs text-muted-foreground @4xl:grid")}>
            <span>Player</span>
            <span>Action</span>
            <span>Block, mob or event</span>
            <span>Held item</span>
            <span>Where</span>
            <span className="text-right">Time</span>
        </div>
    );
}

interface InteractionRowProps {
    interaction: InteractionOut;
    /** Undefined while the member list loads. */
    player: AdminPlayer | undefined;
    online: boolean;
    /** From the last two minutes. */
    fresh: boolean;
    /** Narrow the log to this row's player, block or dimension; shown on hover. */
    onFilter?: (by: "player" | "reference" | "dimension") => void;
}

function InteractionRow({ interaction, player, online, fresh, onFilter }: InteractionRowProps) {
    const action = ACTION[interaction.type];
    const time = new Date(interaction.time);
    const [x, y, z] = interaction.coordinates;

    return (
        <div data-slot="interaction-row" className={cn(rowClasses(fresh), INTERACTION_GRID, "group/row px-3 py-2")}>
            <div className="flex min-w-0 items-center gap-1">
                {player ? (
                    <Link
                        to="/admin/players/$thornyId"
                        params={{ thornyId: `${interaction.thorny_id}` }}
                        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <PlayerName player={player} online={online} size={32} withGamertag />
                    </Link>
                ) : (
                    <span className="flex items-center gap-2">
                        <Skeleton className="size-8 rounded-md" />
                        <Skeleton className="h-4 w-24" />
                    </span>
                )}
                {onFilter && player && <FilterThisButton label={`Only ${player.name}`} onClick={() => onFilter("player")} />}
            </div>

            <div className="justify-self-end @4xl:justify-self-start">
                <Tag tone={action.tone} icon={action.icon}>
                    {action.label}
                </Tag>
            </div>

            <div className="flex min-w-0 items-center gap-2.5">
                <ReferenceIcon interaction={interaction} />
                <div className="min-w-0">
                    <p className="truncate text-sm leading-5">{formatNamespacedId(interaction.reference)}</p>
                    <p className="truncate font-mono text-xs leading-4 text-muted-foreground">{interaction.reference}</p>
                </div>
                {onFilter && (
                    <FilterThisButton label={`Only ${formatNamespacedId(interaction.reference)}`} onClick={() => onFilter("reference")} />
                )}
            </div>

            <p className="hidden min-w-0 items-center gap-2 text-sm text-muted-foreground @4xl:flex">
                {interaction.mainhand ? (
                    <>
                        <ItemTextureIcon item={interaction.mainhand} size={18} />
                        <span className="truncate">{formatNamespacedId(interaction.mainhand)}</span>
                    </>
                ) : (
                    "—"
                )}
            </p>

            <div className="flex min-w-0 items-center gap-2">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <span tabIndex={0} aria-label={dimensionLabel(interaction.dimension)} className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            <DimensionIcon dimension={interaction.dimension} />
                        </span>
                    </TooltipTrigger>
                    <TooltipContent>{dimensionLabel(interaction.dimension)}</TooltipContent>
                </Tooltip>
                <span className="truncate font-mono text-xs tabular-nums">
                    {x}, {y}, {z}
                </span>
                <Button variant="ghost" size="icon" className="size-6 text-muted-foreground" asChild>
                    <a href={`/map?x=${x}&z=${z}&zoom=4`} target="_blank" rel="noreferrer" aria-label="Open on the map">
                        <MapTrifoldIcon />
                    </a>
                </Button>
                {onFilter && KNOWN_DIMENSIONS.includes(interaction.dimension) && <FilterThisButton label={`Only ${dimensionLabel(interaction.dimension)}`} onClick={() => onFilter("dimension")} />}
            </div>

            <span
                className="flex items-center justify-end gap-1.5 text-xs whitespace-nowrap tabular-nums text-muted-foreground"
                title={time.toLocaleString()}
            >
                {fresh && <span className="size-1.5 rounded-full bg-green-500" aria-label="New" />}
                {time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })}
            </span>
        </div>
    );
}

export { ACTION as INTERACTION_ACTIONS, InteractionHeader, InteractionRow };
