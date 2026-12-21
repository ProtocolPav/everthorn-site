import { Link } from "@tanstack/react-router";
import { CodeIcon, CubeIcon, HammerIcon, HandTapIcon, MapTrifoldIcon, SkullIcon, SwordIcon } from "@phosphor-icons/react";

import type { InteractionOut } from "@/api/nexuscore/model";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.tsx";
import { DimensionIcon } from "@/components/admin/dimension.tsx";
import { PlayerName, type AdminPlayer } from "@/components/admin/player-row.tsx";
import { rowClasses } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import type { Tone } from "@/components/admin/tone.ts";
import { dimensionLabel } from "@/lib/projects.ts";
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
    /** Arrived since the log was opened or last refreshed. */
    fresh: boolean;
}

function InteractionRow({ interaction, player, online, fresh }: InteractionRowProps) {
    const action = ACTION[interaction.type];
    const time = new Date(interaction.time);
    const [x, y, z] = interaction.coordinates;

    return (
        <div data-slot="interaction-row" className={cn(rowClasses(fresh), INTERACTION_GRID, "px-3 py-2")}>
            <div className="min-w-0">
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
            </div>

            <div className="justify-self-end @4xl:justify-self-start">
                <Tag tone={action.tone} icon={action.icon}>
                    {action.label}
                </Tag>
            </div>

            <div className="min-w-0">
                <p className="truncate text-sm leading-5">{formatNamespacedId(interaction.reference)}</p>
                <p className="truncate font-mono text-xs leading-4 text-muted-foreground">{interaction.reference}</p>
            </div>

            <p className="hidden truncate text-sm text-muted-foreground @4xl:block">
                {interaction.mainhand ? formatNamespacedId(interaction.mainhand) : "—"}
            </p>

            <div className="flex min-w-0 items-center gap-2">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <span>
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
