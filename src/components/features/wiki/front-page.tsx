import { useMemo } from "react";
import { CaretRightIcon, ScrollIcon } from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { categoryTextColour, getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { GroupHeading } from "@/components/features/wiki/group-heading.tsx";
import { frontPage, type FrontPage } from "@/components/features/wiki/lib/browse-pages.ts";

interface WikiFrontPageProps {
    pages: PageOut[];
    onCategory: (category: string) => void;
}

/** On phones a row of cards is swiped sideways, with the next one peeking in. */
const SWIPE_ROW =
    "max-sm:-mx-5 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none] max-sm:*:w-[78%] max-sm:*:shrink-0 max-sm:*:snap-start";

function Shelf({ shelf, onOpen }: { shelf: FrontPage["shelves"][number]; onOpen: () => void }) {
    const category = getCategory(shelf.category);
    const Icon = category?.icon ?? ScrollIcon;
    const label = category?.label ?? shelf.category;

    return (
        <section aria-label={label} data-slot="wiki-shelf">
            <div className="mb-4 flex items-center gap-2.5">
                <Icon weight="duotone" className={cn("size-6", category && categoryTextColour(category))} />
                <h2 className="flex-1 font-almendra text-2xl leading-tight font-normal [word-spacing:0.1em]">{label}</h2>
                <Button variant="ghost" size="sm" className="-mr-2 font-normal text-muted-foreground" onClick={onOpen}>
                    All {shelf.count}
                    <span className="sr-only">pages in {label}</span>
                    <CaretRightIcon className="size-3" />
                </Button>
            </div>
            {/* Three columns fit three cards: a fourth would stand alone below */}
            <div className={cn("gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 lg:max-xl:*:nth-4:hidden xl:grid-cols-4", SWIPE_ROW)}>
                {shelf.pages.map((page) => (
                    <div key={page.slug}>
                        <WikiArticleCard article={page} showUpdated />
                    </div>
                ))}
            </div>
            <div
                aria-hidden
                className="mt-2.5 h-2.5 rounded-xs bg-linear-to-b from-[oklch(0.62_0.07_60)] to-[oklch(0.48_0.06_55)] shadow-[0_8px_14px_-4px_rgb(0_0_0/0.5)] dark:from-[oklch(0.40_0.055_58)] dark:to-[oklch(0.24_0.035_52)]"
            />
        </section>
    );
}

/** The way into the library: the latest pages shown big, then a shelf for every section. */
export function WikiFrontPage({ pages, onCategory }: WikiFrontPageProps) {
    const { featured, shelves } = useMemo(() => frontPage(pages), [pages]);
    const [lead, ...others] = featured;

    return (
        <div data-slot="wiki-front-page" className="animate-in space-y-10 duration-300 fade-in-0 md:space-y-14">
            {lead && (
                <section aria-label="Fresh ink">
                    <GroupHeading note="Recently updated">Fresh ink</GroupHeading>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <WikiArticleCard article={lead} showUpdated className="md:[&_h3]:text-3xl md:[&_p]:text-sm" />
                        <div className={cn("gap-4 sm:grid sm:grid-cols-2", SWIPE_ROW)}>
                            {others.map((page) => (
                                <div key={page.slug}>
                                    <WikiArticleCard article={page} showUpdated />
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}
            {shelves.map((shelf) => (
                <Shelf key={shelf.category} shelf={shelf} onOpen={() => onCategory(shelf.category)} />
            ))}
            <div className="text-center">
                <Button variant="outline" size="lg" className="font-normal" onClick={() => onCategory("all")}>
                    See all {pages.length} pages
                </Button>
            </div>
        </div>
    );
}
