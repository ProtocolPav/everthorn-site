import { ArrowClockwiseIcon, BooksIcon, CloudWarningIcon, NotePencilIcon } from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll.ts";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { useShownCount } from "@/components/features/wiki/hooks/use-shown-count.ts";
import { groupPages, type PageGroup } from "@/components/features/wiki/lib/browse-pages.ts";
import { viewSort, type WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

function pageCount(count: number): string {
    return count === 1 ? "1 page" : `${count} pages`;
}

/** Cut off after `count` cards; the headings keep saying how many there are in all. */
function firstCards(groups: PageGroup[], count: number) {
    let left = count;
    return groups.flatMap((group) => {
        const cards = group.pages.slice(0, Math.max(0, left));
        left -= group.pages.length;
        return cards.length > 0 ? [{ ...group, cards }] : [];
    });
}

/** The pages as cards, under the days they were updated or written. Search results are one group, best first. */
export function WikiBrowseResults({ pages, view }: { pages: PageOut[]; view: WikiView }) {
    const sort = viewSort(view);
    const [shown, showMore] = useShownCount(JSON.stringify(view));
    const sentinelRef = useInfiniteScroll(shown < pages.length, showMore, `${shown}/${pages.length}`);

    const groups = view.query ? [{ label: `Found for “${view.query}”`, pages }] : groupPages(pages, sort, new Date());

    return (
        <div data-slot="wiki-browse-results" className="animate-in space-y-10 duration-300 fade-in-0 md:space-y-12">
            {firstCards(groups, shown).map(({ label, pages: all, cards }) => (
                <section key={label} aria-label={label}>
                    <div className="mb-4 flex items-center gap-4">
                        <h2 className="min-w-0 truncate font-almendra text-2xl leading-tight font-normal text-[oklch(0.44_0.14_52)] [word-spacing:0.1em] dark:text-[oklch(0.80_0.08_65)]">
                            {label}
                        </h2>
                        <span aria-hidden className="h-px min-w-4 flex-1 bg-linear-to-r from-[oklch(0.72_0.12_60)]/35 to-border" />
                        <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{pageCount(all.length)}</span>
                    </div>
                    <div className={GRID}>
                        {cards.map((page) => (
                            <WikiArticleCard key={page.slug} article={page} showUpdated={sort === "updated"} />
                        ))}
                    </div>
                </section>
            ))}
            <div ref={sentinelRef} className="h-px" />
        </div>
    );
}

export function WikiBrowseSkeleton() {
    return (
        <div role="status" aria-label="Loading the wiki">
            <Skeleton className="mb-4 h-7 w-32" />
            <div className={GRID}>
                {Array.from({ length: 8 }, (_, i) => (
                    <Skeleton key={i} className="aspect-4/3 rounded-xl" />
                ))}
            </div>
        </div>
    );
}

export function WikiBrowseError({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
    return (
        <Empty className="py-20">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <CloudWarningIcon />
                </EmptyMedia>
                <EmptyTitle>The library is closed for a moment</EmptyTitle>
                <EmptyDescription>We couldn't load the wiki. Your filters are still here, so try again.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
                <Button onClick={onRetry} disabled={isRetrying}>
                    <ArrowClockwiseIcon />
                    Try again
                </Button>
            </EmptyContent>
        </Empty>
    );
}

export function WikiBrowseEmpty({ view, onClear }: { view: WikiView; onClear: () => void }) {
    // Drafts without any other filter: there is nothing to clear, there just aren't any
    const hasNoDrafts = view.category === "drafts" && !view.query && !view.tags;

    return (
        <Empty className="py-20">
            <EmptyHeader>
                <EmptyMedia variant="icon">{hasNoDrafts ? <NotePencilIcon /> : <BooksIcon />}</EmptyMedia>
                <EmptyTitle>{hasNoDrafts ? "No drafts" : "Nothing on this shelf"}</EmptyTitle>
                <EmptyDescription>
                    {hasNoDrafts
                        ? "Pages you're still writing show up here, only for you."
                        : view.query
                          ? `No page matches “${view.query}” with these filters.`
                          : "No page matches these filters."}
                </EmptyDescription>
            </EmptyHeader>
            {!hasNoDrafts && (
                <EmptyContent>
                    <Button variant="outline" onClick={onClear}>
                        Show all pages
                    </Button>
                </EmptyContent>
            )}
        </Empty>
    );
}
