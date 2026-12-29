import { useMemo, useRef } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { useScrolledPast } from "@/hooks/use-scrolled-past.ts";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { WikiActiveFilters } from "@/components/features/wiki/active-filters.tsx";
import { WikiBrowseEmpty, WikiBrowseError, WikiBrowseResults, WikiBrowseSkeleton } from "@/components/features/wiki/browse-results.tsx";
import { WikiCategoryTabs } from "@/components/features/wiki/category-tabs.tsx";
import { WikiFilterMenu } from "@/components/features/wiki/filter-menu.tsx";
import { WikiFrontPage, WikiFrontPageSkeleton } from "@/components/features/wiki/front-page.tsx";
import { WikiHero } from "@/components/features/wiki/hero.tsx";
import { useWikiView } from "@/components/features/wiki/hooks/use-wiki-view.ts";
import { browseWiki } from "@/components/features/wiki/lib/browse-pages.ts";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { isFrontPage, parseWikiView, restoredView } from "@/components/features/wiki/lib/wiki-view.ts";
import { WikiLedger } from "@/components/features/wiki/ledger.tsx";
import { WikiMemberActions } from "@/components/features/wiki/member-actions.tsx";
import { WikiSearchBox } from "@/components/features/wiki/search-box.tsx";
import { WikiSectionPicker } from "@/components/features/wiki/section-picker.tsx";
import { WikiSortMenu } from "@/components/features/wiki/sort-menu.tsx";

export const Route = createFileRoute("/_main/wiki/")({
    component: WikiBrowsePage,
    validateSearch: parseWikiView,
    beforeLoad: ({ search }) => {
        const view = typeof window === "undefined" ? null : restoredView(search);
        if (view) throw redirect({ to: "/wiki", search: view, replace: true });
    },
    head: () => ({
        meta: [
            {
                property: 'og:title',
                content: `Everthorn Chronicles`,
            },
            {
                property: 'og:description',
                content: "A community-made encyclopedia of Everthorn.",
            },
            {
                property: 'og:image',
                content: `${import.meta.env.VITE_BASE_URL}/og/wiki.png`,
            },
            {
                property: 'og:url',
                content: `${import.meta.env.VITE_BASE_URL}/wiki`,
            },
            {
                name: 'twitter:title',
                content: `Everthorn Chronicles`
            },
            {
                name: 'twitter:description',
                content: "A community-made encyclopedia of Everthorn."
            },
            {
                name: 'twitter:image',
                content: `${import.meta.env.VITE_BASE_URL}/og/wiki.png`,
            },
            {
                name: 'twitter:url',
                content: `${import.meta.env.VITE_BASE_URL}/wiki`,
            }
        ],
    }),
});

/** From here down the header covers the search box in the heading, first on phones. */
const SEARCH_OUT_OF_SIGHT = 320;

function WikiBrowsePage() {
    const { view, sort, setSort, filter, showAll, showFrontPage } = useWikiView();
    const { thornyUser, isMember, isLoading: isMemberLoading } = useEverthornMember();
    const isDrafts = view.category === "drafts";

    const published = useQuery(wikiCatalogueQuery());
    const drafts = useQuery({ ...wikiCatalogueQuery(false), enabled: isDrafts && isMember });
    const catalogue = isDrafts ? drafts : published;

    const wiki = useMemo(() => published.data && browseWiki(published.data, view), [published.data, view]);
    const pages = useMemo(() => {
        if (!isDrafts) return wiki?.pages;
        if (!isMember && !isMemberLoading) return [];
        const own = drafts.data?.filter((page) => page.author.thorny_id === thornyUser?.thorny_id);
        return own && browseWiki(own, { ...view, category: undefined }).pages;
    }, [isDrafts, isMember, isMemberLoading, wiki, drafts.data, thornyUser?.thorny_id, view]);

    const searchRef = useRef<HTMLInputElement>(null);
    const resultsRef = useRef<HTMLDivElement>(null);
    const isSearchHidden = useScrolledPast(SEARCH_OUT_OF_SIGHT);

    /** From further down, a new choice starts at the top of its results. */
    const toResults = (always = false) => {
        const results = resultsRef.current;
        if (!results) return;
        // The same as the margin below the toolbar, so the first heading isn't hidden behind it
        const isAbove = results.getBoundingClientRect().top < parseFloat(getComputedStyle(results).scrollMarginTop);
        if (always || isAbove) results.scrollIntoView();
    };
    const choose = (change: Parameters<typeof filter>[0]) => {
        filter(change);
        toResults();
    };

    const order = (next: typeof sort) => {
        setSort(next);
        toResults();
    };

    const sections = {
        active: view.category,
        onChoose: (category?: string) => {
            if (category) return choose({ category });
            showFrontPage();
            toResults();
        },
        counts: wiki?.categories,
    };

    return (
        <div className="min-h-screen">
            <WikiHero aside={<WikiLedger pages={published.data} />}>
                <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-7">
                    <WikiSearchBox
                        ref={searchRef}
                        query={view.query ?? ""}
                        onSearch={(query) => filter({ query })}
                        onSubmit={() => {
                            searchRef.current?.blur();
                            toResults(true);
                        }}
                    />
                    {isMember && (
                        <WikiMemberActions
                            onShowDrafts={() => {
                                filter({ category: "drafts" });
                                toResults(true);
                            }}
                        />
                    )}
                </div>
            </WikiHero>

            <div className="sticky top-(--navbar-height) z-30 border-b bg-background">
                <div className="flex items-center gap-2 px-5 py-2.5 md:gap-4 md:px-10">
                    <WikiSectionPicker {...sections} />
                    <WikiCategoryTabs {...sections} />
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Search the wiki"
                            className={cn("max-lg:size-10", !isSearchHidden && "hidden md:invisible md:inline-flex")}
                            onClick={() => {
                                window.scrollTo({ top: 0 });
                                searchRef.current?.focus({ preventScroll: true });
                            }}
                        >
                            <MagnifyingGlassIcon />
                        </Button>
                        <WikiFilterMenu view={view} wiki={wiki} found={pages?.length} onFilter={choose} sort={sort} onSortChange={order} />
                        {/* The front page is not in any order */}
                        {!isFrontPage(view) && <WikiSortMenu sort={sort} onSortChange={order} />}
                    </div>
                </div>
            </div>

            <div ref={resultsRef} className="scroll-mt-32 px-5 py-6 md:px-10 md:py-8">
                <WikiActiveFilters view={view} onFilter={choose} />
                {pages ? (
                    isFrontPage(view) && pages.length > 0 ? (
                        <WikiFrontPage pages={pages} onShowAll={() => choose({ category: "all" })} />
                    ) : pages.length > 0 ? (
                        <WikiBrowseResults pages={pages} view={view} />
                    ) : (
                        <WikiBrowseEmpty view={view} onClear={showAll} />
                    )
                ) : catalogue.isError ? (
                    <WikiBrowseError onRetry={() => void catalogue.refetch()} isRetrying={catalogue.isFetching} />
                ) : (
                    isFrontPage(view) ? <WikiFrontPageSkeleton /> : <WikiBrowseSkeleton />
                )}
            </div>
        </div>
    );
}
