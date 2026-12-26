import { Link } from "@tanstack/react-router";

import type { PageOut } from "@/api/nexuscore/model";
import { CardCover, CardFooter, WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { CategoryTag, StatusTag } from "@/components/features/wiki/page-tags.tsx";
import { cn } from "@/lib/utils.ts";

export type PageCardSize = "small" | "normal" | "wide";

const FRAME =
    "group block overflow-hidden rounded-xl border bg-card outline-none transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function Tags({ article }: { article: PageOut }) {
    return (
        <span className="flex flex-wrap gap-1.5">
            <CategoryTag category={article.category} />
            {article.project && <StatusTag status={article.project.status} />}
        </span>
    );
}

/** One line, with the cover as a small picture. */
function SmallPageCard({ article }: { article: PageOut }) {
    return (
        <Link to="/wiki/$slug" params={{ slug: article.slug }} className={cn(FRAME, "flex items-center gap-3 p-2 pr-3")}>
            <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-black">
                <CardCover key={article.cover_image} article={article} />
            </span>
            <span className="line-clamp-2 min-w-0 flex-1 font-almendra text-lg leading-tight [word-spacing:0.1em]">{article.title}</span>
            <CategoryTag category={article.category} className="shrink-0" />
        </Link>
    );
}

/** Across the page, with room for the whole summary. Where that's too narrow it's the normal card. */
function WidePageCard({ article }: { article: PageOut }) {
    return (
        <div className="@container">
            <div className="@md:hidden">
                <WikiArticleCard article={article} />
            </div>
            <Link to="/wiki/$slug" params={{ slug: article.slug }} className={cn(FRAME, "hidden min-h-44 @md:flex")}>
                <span className="relative w-2/5 shrink-0 overflow-hidden bg-black">
                    <span className="absolute inset-0">
                        <CardCover key={article.cover_image} article={article} />
                    </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                    <Tags article={article} />
                    <span className="line-clamp-2 font-almendra text-2xl leading-tight text-balance [word-spacing:0.1em]">{article.title}</span>
                    {article.summary && <span className="line-clamp-3 text-sm leading-snug text-muted-foreground">{article.summary}</span>}
                    <CardFooter article={article} className="mt-auto pt-1" dateClassName="text-muted-foreground" />
                </span>
            </Link>
        </div>
    );
}

/** Another page of the wiki, as large as the writer wants it. */
export function PageCard({ article, size }: { article: PageOut; size: PageCardSize }) {
    if (size === "small") return <SmallPageCard article={article} />;
    if (size === "wide") return <WidePageCard article={article} />;
    return (
        <div className="mx-auto max-w-80">
            <WikiArticleCard article={article} />
        </div>
    );
}
