import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge.tsx";
import {
    CalendarBlankIcon,
    PencilSimpleIcon,
    LockIcon,
    ArrowLeftIcon,
    FlagCheckeredIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils.ts";
import { getCategoryBadge } from "@/components/features/wiki/config/wiki-options.ts";
import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";
import { formatDate } from "date-fns";
import type { PageOut, ProjectOut } from "@/api/nexuscore/model";
import { projectMilestone } from "@/lib/projects.ts";
import { ProjectLead, WikiAuthor } from "@/components/features/wiki/page-people.tsx";
import { ProjectDetails } from "@/components/features/wiki/page/project-details.tsx";
import { ProjectStatusBadge } from "@/components/features/projects/project-status-badge.tsx";

interface WikiArticleHeaderProps {
    article: PageOut
}

const day = (date: string | Date) => formatDate(date, "d MMM, y");

/** When a project was applied for, started and completed, as far as it has got. */
function ProjectDates({ project }: { project: ProjectOut }) {
    const milestone = projectMilestone(project);

    if (milestone.kind === "applied") {
        return (
            <div className="flex items-center gap-1.5">
                <CalendarBlankIcon weight="duotone" className="size-3.5" />
                <span>Applied {day(milestone.date)}</span>
            </div>
        );
    }

    return (
        <>
            {project.started_on && (
                <div className="flex items-center gap-1.5">
                    <CalendarBlankIcon weight="duotone" className="size-3.5" />
                    <span>Started {day(project.started_on)}</span>
                </div>
            )}
            {milestone.kind === "completed" && (
                <div className="flex items-center gap-1.5">
                    <FlagCheckeredIcon weight="duotone" className="size-3.5" />
                    <span>Completed {day(milestone.date)}</span>
                </div>
            )}
        </>
    );
}

/**
 * The top of a wiki page. A project's page also shows the project's status,
 * its lead (with their Minecraft head), its dates and where it is.
 */
export function WikiArticleHeader({ article }: WikiArticleHeaderProps) {
    const categoryBadge = getCategoryBadge(article.category);
    const project = article.project;
    const leadWroteIt = !project || project.owner.thorny_id === article.author.thorny_id;

    return (
        <header className="relative">
            {/* Cover image or fallback */}
            {article.cover_image ? (
                <div className="relative w-full h-[25vh] md:h-[35vh] overflow-hidden">
                    <img
                        src={article.cover_image}
                        alt={article.title}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-background via-background/50 to-transparent" />
                    <div className="absolute inset-0 bg-linear-to-r from-background/30 to-transparent" />
                </div>
            ) : (
                <div className="relative w-full h-[25vh] md:h-[35vh] overflow-hidden">
                    <WikiPaperMesh slug={article.slug} category={article.category} />
                    <div className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent" />
                </div>
            )}

            {/* Title area */}
            <div className={cn(
                "px-3 md:px-8 py-0 relative z-10 -mt-20 md:-mt-28",
            )}>
                <div className="max-w-5xl mx-auto w-full">
                    <Link
                        to=".."
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-6"
                    >
                        <ArrowLeftIcon className="size-3" weight="bold" />
                        Back to the Chronicles
                    </Link>

                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <Badge className={cn("border text-[10px] uppercase tracking-wider", categoryBadge)}>
                            {article.category}
                        </Badge>
                        {project && <ProjectStatusBadge status={project.status} className="shadow-none" />}
                        {article.locked && (
                            <Badge variant="outline" className="text-[10px] gap-1">
                                <LockIcon weight="bold" className="size-2.5" />
                                Locked
                            </Badge>
                        )}
                        {/* A project's page is a draft exactly while the project is pending, which its status already says */}
                        {!article.published && !project && (
                            <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400">
                                Draft
                            </Badge>
                        )}
                    </div>

                    <h1 className="font-almendra font-normal text-3xl md:text-5xl lg:text-6xl leading-tight mb-4 [word-spacing:0.1em]">
                        {article.title}
                    </h1>

                    {article.summary && (
                        <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mb-6">
                            {article.summary}
                        </p>
                    )}

                    <div className={cn(
                        "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground",
                        project ? "pb-3" : "pb-6 border-b border-border/50",
                    )}>
                        {project ? (
                            <span className="flex items-center gap-1.5">
                                Led by
                                <ProjectLead user={project.owner} className="font-medium text-foreground/80" />
                            </span>
                        ) : (
                            <WikiAuthor user={article.author} className="font-medium text-foreground/80" />
                        )}
                        {project ? (
                            <ProjectDates project={project} />
                        ) : (
                            <div className="flex items-center gap-1.5">
                                <CalendarBlankIcon weight="duotone" className="size-3.5" />
                                <span>{day(article.created_at)}</span>
                            </div>
                        )}
                        {article.updated_at !== article.created_at && (
                            <div className="flex items-center gap-1.5">
                                <PencilSimpleIcon weight="duotone" className="size-3.5" />
                                <span>Edited {day(article.updated_at)}</span>
                            </div>
                        )}
                        {!leadWroteIt && (
                            <span className="flex items-center gap-1.5">
                                Page created by
                                <WikiAuthor user={article.author} className="font-medium text-foreground/80" />
                            </span>
                        )}
                    </div>
                    {project && <ProjectDetails project={project} />}
                </div>
            </div>
        </header>
    );
}
