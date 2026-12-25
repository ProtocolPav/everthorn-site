import { useQuery } from "@tanstack/react-query";

import type { PageOut } from "@/api/nexuscore/model";
import { useListWikiPagesV1GuildsMeWikiGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { nearbyProjects } from "@/components/features/wiki/lib/nearby.ts";

const COUNT = 4;

/** Where to read on: the projects closest to a project, or other pages from the same section. */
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
    if (pages.length === 0) return null;

    const title = isProject ? "Nearby projects" : `More ${getCategory(article.category)?.label.toLowerCase() ?? "pages"}`;

    return (
        <section data-slot="more-pages" className="pt-12">
            <h2 className="mb-4 font-almendra text-2xl leading-tight font-normal [word-spacing:0.1em]">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                {pages.map((page) => (
                    <WikiArticleCard key={page.slug} article={page} />
                ))}
            </div>
        </section>
    );
}
