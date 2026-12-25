import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { DiceFiveIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { pickRandomSlug } from "@/components/features/wiki/lib/random-page.ts";
import { WikiArticleDetailSkeleton } from "@/components/features/wiki/page/article-skeleton.tsx";

/** Kept between visits, so asking for another page never gives the same one again. */
let previousSlug: string | null = null;

export const Route = createFileRoute("/_main/wiki/random")({
    component: RandomWikiPage,
});

/** Goes on to a random wiki page, taking this address's place in the history so Back skips it. */
function RandomWikiPage() {
    const navigate = useNavigate();
    const { data: pages, isError, isFetching, refetch } = useQuery(wikiCatalogueQuery());

    useEffect(() => {
        const slug = pages && pickRandomSlug(pages.map((page) => page.slug), previousSlug);
        if (!slug) return;
        previousSlug = slug;
        void navigate({ to: "/wiki/$slug", params: { slug }, replace: true });
    }, [pages, navigate]);

    const isEmpty = pages?.length === 0;
    if (!isError && !isEmpty) return <WikiArticleDetailSkeleton />;

    return (
        <div className="flex min-h-[70vh] items-center justify-center px-5">
            <Empty className="max-w-md">
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <DiceFiveIcon />
                    </EmptyMedia>
                    <EmptyTitle>{isEmpty ? "No pages to pick from yet" : "Couldn't pick a page"}</EmptyTitle>
                    <EmptyDescription>
                        {isEmpty ? "The first published page will show up here." : "The wiki didn't answer. Try again in a moment."}
                    </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <div className="flex gap-2">
                        {!isEmpty && (
                            <Button onClick={() => void refetch()} disabled={isFetching}>
                                Try again
                            </Button>
                        )}
                        <Button variant="outline" asChild>
                            <Link to="/wiki" search={{ category: "all" }}>All pages</Link>
                        </Button>
                    </div>
                </EmptyContent>
            </Empty>
        </div>
    );
}
