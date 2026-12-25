import { useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { NewspaperClippingIcon } from "@phosphor-icons/react";
import { WikiArticleHeader } from "@/components/features/wiki/page/article-header.tsx";
import { WikiArticleContent } from "@/components/features/wiki/page/article-content.tsx";
import { WikiArticleTags } from "@/components/features/wiki/page/article-tags.tsx";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { WikiPageEditor } from "@/components/features/wiki/editor/lazy-page-editor.tsx";
import { wikiShareTags } from "@/components/features/wiki/lib/share-tags.ts";
import { getWikiShareInfo } from "@/components/features/wiki/server/share-info.ts";
import { WikiArticleDetailSkeleton } from "@/components/features/wiki/page/article-skeleton.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { useGetWikiPageV1GuildsMeWikiSlugGet, useListWikiPagesV1GuildsMeWikiGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import {useEverthornMember} from "@/hooks/use-everthorn-member"

export const Route = createFileRoute("/_main/wiki/$slug")({
    component: WikiArticlePage,
    // In the address, so going back closes the editor and a reload doesn't.
    validateSearch: (search: Record<string, unknown>): { edit?: true } => (search.edit ? { edit: true } : {}),
    // Only previews of shared links need this, and those are read from the server's
    // HTML. Moving around inside the site doesn't wait for it.
    loader: ({ params }) => (typeof window === "undefined" ? getWikiShareInfo({ data: params.slug }) : null),
    staleTime: Infinity,
    head: ({ params, loaderData }) => ({
        meta: wikiShareTags(params.slug, loaderData, import.meta.env.VITE_BASE_URL),
    }),
});

function WikiArticlePage() {
    const { slug } = Route.useParams();
    const { edit } = Route.useSearch();
    const navigate = useNavigate();
    const cameFromEditor = useRef(false);
    const { data: article, isLoading, error } = useGetWikiPageV1GuildsMeWikiSlugGet(slug);
    const {isCM, thornyUser, isMember, isLoading: isMemberLoading} = useEverthornMember()

    const { data: relatedArticles } = useListWikiPagesV1GuildsMeWikiGet({
        category: article?.category,
        published: true,
        page_size: 4,
    });

    const filteredRelated = relatedArticles?.filter((a) => a.slug !== slug).slice(0, 3);

    const canEdit = isCM || (isMember && !article?.locked) || (article?.locked && thornyUser?.thorny_id === article?.author.thorny_id)

    if (isLoading || (edit && isMemberLoading)) {
        return <WikiArticleDetailSkeleton />;
    }

    const isNotFound = error?.status === 404 || (!article && !error);

    if (isNotFound) {
        return (
            <div className="min-h-screen flex items-center justify-center px-5">
                <Empty className="max-w-md">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <NewspaperClippingIcon />
                        </EmptyMedia>
                        <EmptyTitle>Page not found</EmptyTitle>
                        <EmptyDescription>
                            We couldn't find a page at{" "}
                            <span className="font-mono text-foreground/80">/wiki/{slug}</span>{" "}
                            yet. You can create it, or go back to the wiki.
                        </EmptyDescription>
                        <div className="mt-5 flex flex-col items-center gap-3">
                            {isMember ? (
                                <Button asChild>
                                    <Link to="/wiki/new" search={{ slug }}>
                                        Create this page
                                    </Link>
                                </Button>
                            ) : null}
                            <Link
                                to="/wiki"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                                Return to Chronicles
                            </Link>
                        </div>
                    </EmptyHeader>
                </Empty>
            </div>
        );
    }

    if (error || !article) {
        return (
            <div className="min-h-screen flex items-center justify-center px-5">
                <Empty className="max-w-md">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <NewspaperClippingIcon />
                        </EmptyMedia>
                        <EmptyTitle>Page not found</EmptyTitle>
                        <EmptyDescription>
                            We couldn't find this wiki page. It may have been
                            moved, renamed, or deleted.
                        </EmptyDescription>
                        <Link
                            to="/wiki"
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-4"
                        >
                            Return to the Archives
                        </Link>
                    </EmptyHeader>
                </Empty>
            </div>
        );
    }

    if (edit && canEdit && thornyUser) {
        cameFromEditor.current = true;
        return <WikiPageEditor key={slug} page={article} writer={thornyUser} isStaff={isCM} />;
    }

    const startEditing = () => void navigate({ to: "/wiki/$slug", params: { slug }, search: { edit: true }, resetScroll: false, viewTransition: true });
    // The page is already in sight when the editor closes, so it doesn't fade in again.
    const fadeIn = cameFromEditor.current ? false : { opacity: 0, y: 10 };

    return (
        <div className="min-h-screen">
            <WikiArticleHeader article={article} />

            <div className="px-3 md:px-8 pt-5">
                <div className="max-w-5xl mx-auto">
                    <article>
                        <motion.div
                            initial={fadeIn}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                        >
                            <WikiArticleContent
                                key={`${slug} ${article.updated_at}`}
                                article={article}
                                onEdit={canEdit ? startEditing : undefined}
                            />
                        </motion.div>

                        {article.tags.length > 0 && (
                            <div className="pt-6 border-t border-border/50">
                                <WikiArticleTags tags={article.tags} />
                            </div>
                        )}
                    </article>

                    {filteredRelated && filteredRelated.length > 0 && (
                        <motion.section
                            className="pt-10"
                            initial={fadeIn}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.2 }}
                        >
                            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-6">
                                More from {article.category.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredRelated.map((related) => (
                                    <WikiArticleCard
                                        key={related.slug}
                                        article={related}
                                    />
                                ))}
                            </div>
                        </motion.section>
                    )}
                </div>
            </div>
        </div>
    );
}
