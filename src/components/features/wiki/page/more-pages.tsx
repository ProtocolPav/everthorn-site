import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { useListWikiPagesV1GuildsMeWikiGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { nearbyProjects } from "@/components/features/wiki/lib/nearby.ts";
import { Button } from "@/components/ui/button.tsx";

const COUNT = 8;

/** Which ways a row can still scroll. */
function useRowEnds(count: number) {
    const row = useRef<HTMLUListElement>(null);
    const [ends, setEnds] = useState({ left: false, right: false });

    useEffect(() => {
        const list = row.current;
        if (!list) return;
        const update = () => {
            const left = list.scrollLeft > 1;
            const right = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
            setEnds((old) => (old.left === left && old.right === right ? old : { left, right }));
        };
        update();
        list.addEventListener("scroll", update, { passive: true });
        const resized = new ResizeObserver(update);
        resized.observe(list);
        return () => {
            list.removeEventListener("scroll", update);
            resized.disconnect();
        };
    }, [count]);

    /** Nearly a whole view further, so the card at the edge stays in sight. Snapping does the rest. */
    const scroll = (direction: 1 | -1) => {
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.9, behavior: isCalm ? "auto" : "smooth" });
    };

    return { row, ends, scroll };
}

/** Where to read on, after the page: the projects closest to a project, or other pages from the same section. */
export function MorePages({ article }: { article: PageOut }) {
    const isProject = !!article.project;
    // Only the whole wiki says which projects are close.
    const { data: everything } = useQuery({ ...wikiCatalogueQuery(), enabled: isProject });
    const { data: section } = useListWikiPagesV1GuildsMeWikiGet(
        { category: article.category, published: true, page_size: COUNT + 1 },
        { query: { enabled: !isProject } },
    );

    const pages = isProject
        ? nearbyProjects(article, everything ?? [], COUNT)
        : (section ?? []).filter(({ slug }) => slug !== article.slug).slice(0, COUNT);
    const { row, ends, scroll } = useRowEnds(pages.length);
    if (pages.length === 0) return null;

    const title = isProject ? "Nearby projects" : `More ${getCategory(article.category)?.label.toLowerCase() ?? "pages"}`;

    return (
        <section data-slot="more-pages" className="mx-auto mt-16 max-w-5xl border-t border-border/50 pt-8">
            <div className="mb-3 flex h-9 items-center justify-between gap-4">
                <h2 className="font-almendra text-2xl leading-tight font-normal [word-spacing:0.1em]">{title}</h2>
                {(ends.left || ends.right) && (
                    // Fingers swipe the row itself
                    <div className="flex gap-2 pointer-coarse:hidden">
                        <Button variant="outline" size="icon" aria-label="Scroll back" disabled={!ends.left} onClick={() => scroll(-1)}>
                            <CaretLeftIcon />
                        </Button>
                        <Button variant="outline" size="icon" aria-label="Scroll on" disabled={!ends.right} onClick={() => scroll(1)}>
                            <CaretRightIcon />
                        </Button>
                    </div>
                )}
            </div>
            {/* Below `lg` it runs to the edges of the screen. The next card peeks in, so it shows that there is more. */}
            <ul
                ref={row}
                className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:-mx-8 md:scroll-px-8 md:px-8 lg:-mx-1 lg:scroll-px-1 lg:px-1"
            >
                {pages.map((page) => (
                    <li key={page.slug} className="w-[80%] shrink-0 snap-start sm:w-76">
                        <WikiArticleCard article={page} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
