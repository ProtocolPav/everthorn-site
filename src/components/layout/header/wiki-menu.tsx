import { DiceFiveIcon, ListDashesIcon, PlusSquareIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { useListWikiPagesV1GuildsMeWikiGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { Skeleton } from "@/components/ui/skeleton";
import { getVisibleCategories } from "@/components/features/wiki/config/wiki-options.ts";
import { forgetWikiFilters } from "@/components/features/wiki/lib/wiki-view.ts";
import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";
import { MenuLink } from "./menu-link";

interface WikiLinksProps {
    className?: string;
    onNavigate: () => void;
}

/** One link per wiki category, in its own colour. */
export function WikiCategoryLinks({ className, onNavigate }: WikiLinksProps) {
    return getVisibleCategories(true, false).map(({ slug, label, icon, tint }) => (
        <MenuLink
            key={slug}
            to="/wiki"
            search={{ category: slug }}
            activeOptions={{ exact: true }}
            icon={icon ?? ListDashesIcon}
            tint={tint}
            className={className}
            onClick={onNavigate}
        >
            {label}
        </MenuLink>
    ));
}

/** A plain link to the wiki brings back the filters it was left with, so this one lets go of them first. */
export function AllPagesLink({ className, onNavigate }: WikiLinksProps) {
    const showAll = () => {
        forgetWikiFilters();
        onNavigate();
    };

    return (
        <MenuLink to="/wiki" activeOptions={{ exact: true }} icon={ListDashesIcon} className={className} onClick={showAll}>
            All pages
        </MenuLink>
    );
}

export function RandomPageLink({ className, onNavigate }: WikiLinksProps) {
    return (
        <MenuLink to="/wiki/random" icon={DiceFiveIcon} className={className} onClick={onNavigate}>
            Random page
        </MenuLink>
    );
}

export function WritePageLink({ className, onNavigate }: WikiLinksProps) {
    return (
        <MenuLink to="/wiki/new" icon={PlusSquareIcon} className={className} onClick={onNavigate}>
            Write a page
        </MenuLink>
    );
}

/** The latest page with its cover. Leaves its space empty when the wiki can't be reached. */
function NewestPage({ onNavigate }: { onNavigate: () => void }) {
    const { data: pages, isLoading } = useListWikiPagesV1GuildsMeWikiGet({
        published: true,
        sort_by: "created_at",
        sort_order: "desc",
        page_size: 1,
    });
    const page = pages?.[0];

    if (isLoading) return <Skeleton className="h-full rounded-lg" />;
    if (!page) return null;

    return (
        <Link
            to="/wiki/$slug"
            params={{ slug: page.slug }}
            onClick={onNavigate}
            data-slot="newest-page"
            // The cover is dark in both themes
            className="dark group/newest relative isolate flex flex-col justify-end overflow-hidden rounded-lg px-4 py-3 text-white outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-inset"
        >
            <div className="absolute inset-0 -z-10 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/newest:scale-104 motion-reduce:transition-none">
                {page.cover_image ? (
                    <img src={page.cover_image} alt="" className="size-full animate-in object-cover duration-300 fade-in-0" />
                ) : (
                    <WikiPaperMesh slug={page.slug} category={page.category} snapshot />
                )}
            </div>
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 to-black/10" />
            <span className="line-clamp-2 font-almendra text-[22px] leading-tight [word-spacing:0.1em]">{page.title}</span>
            <span className="text-[13px] text-white/80">Newest page</span>
        </Link>
    );
}

/** What the desktop bar opens under Wiki. */
export function WikiMenu({ canWrite, onNavigate }: { canWrite: boolean; onNavigate: () => void }) {
    return (
        <div data-slot="wiki-menu" className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)_minmax(0,1.1fr)] gap-4 lg:gap-6">
            <div className="grid grid-cols-2 content-start gap-x-2 gap-y-0.5">
                <WikiCategoryLinks onNavigate={onNavigate} />
            </div>
            <div className="grid content-start gap-0.5 border-l border-foreground/10 pl-3 lg:pl-4">
                <AllPagesLink onNavigate={onNavigate} />
                <RandomPageLink onNavigate={onNavigate} />
                {canWrite && <WritePageLink onNavigate={onNavigate} />}
            </div>
            <NewestPage onNavigate={onNavigate} />
        </div>
    );
}
