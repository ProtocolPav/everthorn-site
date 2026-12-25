import { Link } from "@tanstack/react-router";
import { BlueprintIcon, CalendarBlankIcon, ClockIcon } from "@phosphor-icons/react";
import { formatDate, formatDistanceToNowStrict } from "date-fns";

import type { PageOut, ProjectOut } from "@/api/nexuscore/model";
import { useGetWikiPageV1GuildsMeWikiSlugGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { cn } from "@/lib/utils";
import { projectMilestone } from "@/lib/projects.ts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";
import { ProjectLead, WikiAuthor } from "@/components/features/wiki/page-people.tsx";
import { CategoryTag, StatusTag } from "@/components/features/wiki/page-tags.tsx";

interface WikiArticleCardProps {
    article: PageOut;
    /** Show when the page was last updated instead of its own date, for lists in that order. */
    showUpdated?: boolean;
    className?: string;
}

/** "Since Mar 2025", "Completed Jun 2026" or "Applied Dec 2026". */
function projectDateText(project: ProjectOut): string {
    const milestone = projectMilestone(project);
    const month = formatDate(milestone.date, "MMM y");
    if (milestone.kind === "applied") return `Applied ${month}`;
    if (milestone.kind === "completed") return `Completed ${month}`;
    return project.status === "ongoing" ? `Since ${month}` : `Started ${month}`;
}

/** "5 minutes ago" for a week, then the day. */
function updatedText(updated: Date): string {
    const isRecent = Date.now() - updated.getTime() < 7 * 86_400_000;
    return isRecent ? formatDistanceToNowStrict(updated, { addSuffix: true }) : formatDate(updated, "d MMM, y");
}

/**
 * A wiki page as a card. A project's page also shows the project's status, its
 * lead (with their Minecraft head) and when it started or was completed.
 */
export function WikiArticleCard({ article, showUpdated = false, className }: WikiArticleCardProps) {
    const project = article.project;

    return (
        <Link to="/wiki/$slug" params={{ slug: article.slug }} className="block h-full">
            <Card
                className={cn(
                    "group relative overflow-hidden bg-black border-0 p-0 cursor-pointer",
                    "aspect-4/3 h-full",
                    className
                )}
            >
                {/* Cover */}
                {article.cover_image ? (
                    <img
                        src={article.cover_image}
                        alt={article.title}
                        loading="lazy"
                        className="object-cover w-full h-full group-hover:scale-[1.02] transition-transform duration-170 ease-out"
                    />
                ) : (
                    <WikiPaperMesh slug={article.slug} category={article.category} snapshot />
                )}

                {/* Gradient overlays */}
                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute inset-0 bg-linear-to-r from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Category and status share one row, so their tops line up. Covers are dark in both themes, so the tags are too. */}
                <div className="dark absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <CategoryTag category={article.category} />
                    {project && <StatusTag status={project.status} />}
                </div>

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="font-almendra font-normal text-xl leading-snug text-white mb-1.5 line-clamp-2 [word-spacing:0.1em] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
                        {article.title}
                    </h3>

                    <p className="text-xs text-white/70 line-clamp-1 leading-relaxed mb-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                        {article.summary}
                    </p>

                    <div className="flex items-center justify-between gap-3">
                        {project ? (
                            <ProjectLead user={project.owner} size="sm" className="text-xs text-white/85" />
                        ) : (
                            <WikiAuthor user={article.author} size="sm" className="text-xs text-white/85" />
                        )}
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-white/55">
                            {showUpdated ? (
                                <>
                                    <ClockIcon weight="duotone" className="size-3" />
                                    <span className="sr-only">Updated</span>
                                    {updatedText(new Date(article.updated_at))}
                                </>
                            ) : (
                                <>
                                    <CalendarBlankIcon weight="duotone" className="size-3" />
                                    {project ? projectDateText(project) : formatDate(article.created_at, "d MMM, y")}
                                </>
                            )}
                        </span>
                    </div>
                </div>
            </Card>
        </Link>
    )
}

/** A wiki card for a page known only by its slug, e.g. a featured project or a map pin. */
export function WikiArticleCardBySlug({ slug, className }: { slug: string; className?: string }) {
    const { data: article, isLoading } = useGetWikiPageV1GuildsMeWikiSlugGet(slug);

    if (isLoading) return <Skeleton className={cn("aspect-4/3 w-full rounded-xl", className)} />;

    if (!article) {
        return (
            <Empty className={cn("aspect-4/3 w-full border border-dashed p-0", className)}>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <BlueprintIcon />
                    </EmptyMedia>
                    <EmptyTitle>Page not found</EmptyTitle>
                    <EmptyDescription>We couldn't load this wiki page.</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    return <WikiArticleCard article={article} className={className} />;
}
