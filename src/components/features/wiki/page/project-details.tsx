import { DiscordLogoIcon, GlobeHemisphereWestIcon, MapPinIcon, MapTrifoldIcon } from "@phosphor-icons/react";

import type { ProjectOut } from "@/api/nexuscore/model";
import { useGetGuildV1GuildsMeGet } from "@/api/nexuscore/guilds/guilds.ts";
import { dimensionLabel } from "@/lib/dimensions.ts";
import { discordThreadUrl, formatCoordinates, projectMapUrl } from "@/lib/projects.ts";
import { CopyButton } from "@/components/admin/copy-button.tsx";

const linkClass = "inline-flex items-center gap-1.5 hover:text-foreground transition-colors";

/**
 * Where a project is: coordinates to copy, its dimension, the world map and,
 * once it has one, its Discord thread. Shown under a project page's header.
 */
export function ProjectDetails({ project }: { project: ProjectOut }) {
    const guild = useGetGuildV1GuildsMeGet();
    const threadUrl = project.thread_id && guild.data ? discordThreadUrl(guild.data.guild_id, project.thread_id) : undefined;

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground py-3 border-b border-border/50">
            <span className="inline-flex items-center gap-1">
                <MapPinIcon weight="duotone" className="size-3.5" />
                <span className="font-mono tabular-nums text-foreground/80">{formatCoordinates(project.coordinates)}</span>
                <CopyButton
                    value={project.coordinates.map((value) => Math.round(value)).join(" ")}
                    label="Coordinates"
                    className="size-5"
                />
            </span>
            <span className="inline-flex items-center gap-1.5">
                <GlobeHemisphereWestIcon weight="duotone" className="size-3.5" />
                {dimensionLabel(project.dimension)}
            </span>
            {project.dimension === "minecraft:overworld" && (
                <a href={projectMapUrl(project.coordinates)} target="_blank" rel="noreferrer" className={linkClass}>
                    <MapTrifoldIcon weight="duotone" className="size-3.5" />
                    Show on map
                </a>
            )}
            {threadUrl && (
                <a href={threadUrl} target="_blank" rel="noreferrer" className={linkClass}>
                    <DiscordLogoIcon weight="duotone" className="size-3.5" />
                    Discord thread
                </a>
            )}
        </div>
    );
}
