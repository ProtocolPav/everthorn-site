import { Link } from "@tanstack/react-router";
import { formatDate, formatDistanceToNowStrict } from "date-fns";

import type { ProjectOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { formatCoordinates, projectCoverStyle, projectDate, projectStatusLabel } from "@/lib/projects.ts";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { DimensionName } from "@/components/admin/dimension.tsx";
import { ItemRow } from "@/components/admin/item-row.tsx";
import { PlayerName, playerFromUser } from "@/components/admin/player-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { projectStatusTone } from "@/components/admin/tone.ts";

/** The project's wiki cover, or the gradient worked out from its coordinates. */
function ProjectCover({ project, className }: { project: Pick<ProjectOut, "cover_image" | "coordinates" | "name">; className?: string }) {
    return (
        <div data-slot="project-cover" className={cn("overflow-hidden rounded-lg bg-row", className)}>
            {project.cover_image ? (
                <img src={project.cover_image} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
                <div className="size-full" style={projectCoverStyle(project.coordinates)} />
            )}
        </div>
    );
}

function ProjectStatusTag({ status, className }: { status: string; className?: string }) {
    return (
        <Tag tone={projectStatusTone(status)} className={className}>
            {projectStatusLabel(status)}
        </Tag>
    );
}

/** Coordinates in mono with a copy button. */
function ProjectCoordinates({ coordinates, className }: { coordinates: number[]; className?: string }) {
    const text = formatCoordinates(coordinates);
    return (
        <span className={cn("inline-flex items-center gap-1 font-mono text-xs text-foreground tabular-nums", className)}>
            {text}
            <CopyButton value={text.replaceAll(",", "")} label="Coordinates" className="relative z-10" />
        </span>
    );
}

/** Opens the project dialog by putting its id in the page's search params. */
function OpenProjectLink({ project, className, children }: { project: ProjectOut; className?: string; children?: React.ReactNode }) {
    return (
        <Link
            // Typed as the projects page; elsewhere `prev` is that page's (unrelated, usually empty) search.
            from="/admin/projects"
            to="/admin/projects"
            search={(prev) => ({ ...prev, project: project.project_id })}
            aria-label={children ? undefined : `Open ${project.name}`}
            className={className}
        >
            {children}
        </Link>
    );
}

/** For a whole row wrapped in OpenProjectLink. */
const projectLinkClass = "block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

/**
 * A project in the grid: cover with its status, name, description, owner and
 * date, then dimension and coordinates. The whole card opens the dialog.
 */
function ProjectTile({ project }: { project: ProjectOut }) {
    const owner = playerFromUser(project.owner);
    return (
        <article
            data-slot="project-tile"
            className="group/tile relative flex flex-col gap-2 rounded-xl bg-row p-1.5 [--surface:var(--row)] transition-colors hover:bg-row-live hover:[--surface:var(--row-live)]"
        >
            <OpenProjectLink
                project={project}
                className="absolute inset-0 z-[1] rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <div className="relative">
                <ProjectCover project={project} className="aspect-video" />
                <ProjectStatusTag status={project.status} className="absolute top-2 right-2 bg-black/70" />
            </div>
            <div className="flex flex-col gap-1 px-1.5">
                <h3 className="truncate text-sm leading-5 font-bold">{project.name}</h3>
                <p className="line-clamp-2 min-h-8 text-xs leading-4 text-muted-foreground">{project.description}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                    <PlayerName player={owner} />
                    <span className="shrink-0 text-xs text-muted-foreground">{formatDate(projectDate(project), "MMM yyyy")}</span>
                </div>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border/50 px-1.5 pt-1.5 text-xs">
                <DimensionName dimension={project.dimension} className="text-muted-foreground" />
                <ProjectCoordinates coordinates={project.coordinates} />
            </div>
        </article>
    );
}

interface ProjectListRowProps {
    project: ProjectOut;
    /** What the second line says after the owner, e.g. "applied 2 days ago". */
    when?: string;
    /** Buttons on the right. They sit above the row's link. */
    actions?: React.ReactNode;
    /** Show the status tag next to the name. */
    showStatus?: boolean;
}

/** A project as a row: cover thumbnail, name and status, description, owner and place. */
function ProjectListRow({ project, when, actions, showStatus = true }: ProjectListRowProps) {
    const owner = playerFromUser(project.owner);
    const date = when ?? formatDate(projectDate(project), "MMM d, yyyy");
    return (
        <ItemRow
            className="relative items-center transition-colors hover:bg-row-live hover:[--surface:var(--row-live)]"
            leading={<ProjectCover project={project} className="h-14 w-24" />}
            title={project.name}
            badge={showStatus ? <ProjectStatusTag status={project.status} /> : undefined}
            meta={project.description}
            value={actions ? <div className="relative z-10 flex items-center gap-2">{actions}</div> : undefined}
        >
            <OpenProjectLink
                project={project}
                className="absolute inset-0 z-[1] rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <PlayerName player={owner} className="text-foreground" />
                <span>{date}</span>
                <span aria-hidden="true">·</span>
                <DimensionName dimension={project.dimension} />
                <span aria-hidden="true">·</span>
                <ProjectCoordinates coordinates={project.coordinates} className="text-muted-foreground" />
            </div>
        </ItemRow>
    );
}

/** "applied 2 days ago", from when the project became pending. */
function appliedAgo(project: Pick<ProjectOut, "status_since">) {
    return `applied ${formatDistanceToNowStrict(new Date(project.status_since), { addSuffix: true })}`;
}

export { appliedAgo, OpenProjectLink, projectLinkClass, ProjectCoordinates, ProjectCover, ProjectListRow, ProjectStatusTag, ProjectTile };
