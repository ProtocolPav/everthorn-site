import { useState } from "react";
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

/** The cover fades in once it has loaded. One that can't load, e.g. a dead link to another site, becomes a drawn one. */
export function CardCover({ article }: { article: PageOut }) {
    const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");

    if (!article.cover_image || state === "failed") {
        return <WikiPaperMesh slug={article.slug} category={article.category} snapshot />;
    }

    return (
        <img
            ref={(image) => {
                // It can be there, or have failed, before React listens
                if (image?.complete) setState(image.naturalWidth > 0 ? "loaded" : "failed");
            }}
            src={article.cover_image}
            // The title is right below it
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setState("loaded")}
            onError={() => setState("failed")}
            className={cn(
                "size-full object-cover transition-[opacity,scale] duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100",
                state === "loading" && "opacity-0",
            )}
        />
    );
}

interface CardFooterProps extends Pick<WikiArticleCardProps, "article" | "showUpdated" | "className"> {
    dateClassName?: string;
}

/** Who it's by and from when: at the bottom of a card in every size. */
export function CardFooter({ article, showUpdated = false, className, dateClassName }: CardFooterProps) {
    const project = article.project;

    return (
        <div className={cn("flex items-center justify-between gap-3 text-xs", className)}>
            {project ? <ProjectLead user={project.owner} size="sm" /> : <WikiAuthor user={article.author} size="sm" />}
            <span className={cn("flex shrink-0 items-center gap-1 text-[11px]", dateClassName)}>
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
    );
}

/**
 * A wiki page as a card. A project's page also shows the project's status, its
 * lead (with their Minecraft head) and when it started or was completed.
 */
export function WikiArticleCard({ article, showUpdated = false, className }: WikiArticleCardProps) {
    const project = article.project;

    return (
        <Link
            to="/wiki/$slug"
            params={{ slug: article.slug }}
            className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
            <Card
                className={cn(
                    "relative overflow-hidden bg-black border-0 p-0 cursor-pointer",
                    "aspect-4/3 h-full",
                    className
                )}
            >
                <CardCover key={article.cover_image} article={article} />

                {/* Dark enough behind the text for covers that have lettering of their own */}
                <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/65 via-[6rem] to-transparent to-[12rem]" />
                {/* Without an edge the dark bottom melts into the page */}
                <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-white/10 ring-inset" />

                {/* Category and status share one row, so their tops line up. Covers are dark in both themes, so the tags are too. */}
                <div className="dark absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <CategoryTag category={article.category} />
                    {project && <StatusTag status={project.status} />}
                </div>

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="font-almendra font-normal text-xl leading-snug text-white mb-1 line-clamp-2 text-balance [word-spacing:0.1em] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
                        {article.title}
                    </h3>

                    {article.summary && (
                        <p className="text-xs text-white/75 line-clamp-1 leading-relaxed mb-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                            {article.summary}
                        </p>
                    )}

                    <CardFooter article={article} showUpdated={showUpdated} className="text-white/85" dateClassName="text-white/65" />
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
