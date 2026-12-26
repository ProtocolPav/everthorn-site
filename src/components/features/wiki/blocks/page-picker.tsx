import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import type { PageOut } from "@/api/nexuscore/model";
import { CardCover } from "@/components/features/wiki/article-card.tsx";
import { useWikiLinkContext } from "@/components/features/wiki/editor/wiki-link-context.tsx";
import { searchPages } from "@/components/features/wiki/lib/browse-pages.ts";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import { CategoryTag } from "@/components/features/wiki/page-tags.tsx";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command.tsx";

const SHOWN = 6;

/** Finds a page of the wiki by its title, tags or people. Starts with the ones that were edited last. */
export function PagePicker({ onPick }: { onPick: (page: PageOut) => void }) {
    const { currentSlug } = useWikiLinkContext();
    const [search, setSearch] = useState("");
    const { data, isError } = useQuery(wikiCatalogueQuery());
    const pages = useMemo(() => {
        const others = (data ?? []).filter(({ slug }) => slug !== currentSlug);
        const latestFirst = [...others].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        return searchPages(latestFirst, search).slice(0, SHOWN);
    }, [data, currentSlug, search]);

    let note: string | null = null;
    if (isError) note = "The list of pages didn't load. Try again in a moment.";
    else if (!data) note = "Loading the pages…";
    else if (pages.length === 0) note = "No page like that. Try another word from its title.";

    return (
        <Command shouldFilter={false} label="Find a page" className="h-auto rounded-md border bg-transparent dark:bg-input/30">
            <CommandInput placeholder="Find a page" value={search} onValueChange={setSearch} />
            <CommandList className="max-h-72">
                {note && <p className="px-3 py-4 text-center text-muted-foreground">{note}</p>}
                <div className="p-1">
                    {pages.map((page) => (
                        <CommandItem key={page.slug} value={page.slug} onSelect={() => onPick(page)} className="gap-3">
                            <span className="relative h-8 w-11 shrink-0 overflow-hidden rounded-sm bg-black">
                                <CardCover key={page.cover_image} article={page} />
                            </span>
                            <span className="min-w-0 flex-1 truncate">{page.title}</span>
                            <CategoryTag category={page.category} className="shrink-0" />
                        </CommandItem>
                    ))}
                </div>
            </CommandList>
        </Command>
    );
}
