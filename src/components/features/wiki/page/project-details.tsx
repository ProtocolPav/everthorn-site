import { GlobeHemisphereWestIcon, MapPinIcon, MapTrifoldIcon } from "@phosphor-icons/react";

import type { ProjectOut } from "@/api/nexuscore/model";
import { dimensionLabel } from "@/lib/dimensions.ts";
import { formatCoordinates } from "@/lib/projects.ts";
import { mapLink } from "@/lib/map-link.ts";
import { CopyButton } from "@/components/admin/copy-button.tsx";

const linkClass = "inline-flex items-center gap-1.5 hover:text-foreground transition-colors";

/**
 * Where a project is: coordinates to copy, its dimension and the world map.
 * Shown under a project page's header.
 *
 * No Discord thread link yet: NexusCore sends Discord IDs as JSON numbers, which
 * JavaScript rounds, so a link built from `thread_id` would point elsewhere.
 */
export function ProjectDetails({ project }: { project: ProjectOut }) {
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
                <a href={mapLink(project.coordinates, project.dimension)} target="_blank" rel="noreferrer" className={linkClass}>
                    <MapTrifoldIcon weight="duotone" className="size-3.5" />
                    Show on map
                </a>
            )}
        </div>
    );
}
