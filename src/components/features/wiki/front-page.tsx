import { useMemo } from "react";
import {
    ArchiveIcon,
    BooksIcon,
    CalendarStarIcon,
    CompassIcon,
    FeatherIcon,
    HammerIcon,
    SealCheckIcon,
    SparkleIcon,
} from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { GroupHeading } from "@/components/features/wiki/group-heading.tsx";
import { type FeaturedPage, type FeaturedReason, featuredPages } from "@/components/features/wiki/lib/featured.ts";

const REASONS: Record<FeaturedReason, { label: string; icon: React.ElementType }> = {
    updated: { label: "Fresh ink", icon: FeatherIcon },
    new: { label: "Newest page", icon: SparkleIcon },
    building: { label: "Being built", icon: HammerIcon },
    finished: { label: "Latest finished build", icon: SealCheckIcon },
    story: { label: "Today's story", icon: BooksIcon },
    today: { label: "Page of the day", icon: CalendarStarIcon },
    guide: { label: "Good to know", icon: CompassIcon },
    archive: { label: "From the archives", icon: ArchiveIcon },
};

/** Six columns for the main card, three for the four beside it, four for the row below. */
const GRID = "grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-y-6";
const LEAD = "sm:col-span-2 lg:col-span-6 lg:row-span-2";
const BESIDE = "lg:col-span-3";
const BELOW = "lg:col-span-4";

/** On phones a row of cards is swiped sideways, with the next one peeking in. Wider, its cards join the grid around it. */
const SWIPE_ROW =
    "max-sm:-mx-5 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:gap-3 max-sm:overflow-x-auto max-sm:px-5 max-sm:py-1 max-sm:[scrollbar-width:none] max-sm:*:w-[80%] max-sm:*:shrink-0 max-sm:*:snap-start sm:contents";

interface SpotProps {
    featured: FeaturedPage;
    className?: string;
    cardClassName?: string;
    /** As high as the cards beside it on a wide screen, whatever its cover's own size. */
    fillsHeight?: boolean;
}

/** One featured page, with a line above it that says why it's there. */
function Spot({ featured, className, cardClassName, fillsHeight }: SpotProps) {
    const { label, icon: Icon } = REASONS[featured.reason];

    return (
        <div data-slot="featured-spot" className={cn("flex min-w-0 flex-col gap-2", className)}>
            <p className="flex items-center gap-1.5 text-[13px] leading-5 text-foreground/75">
                <Icon weight="duotone" className="size-4 shrink-0 text-[oklch(0.44_0.14_52)] dark:text-[oklch(0.80_0.08_65)]" />
                <span className="truncate">{label}</span>
            </p>
            <div className={cn(fillsHeight && "lg:relative lg:flex-1")}>
                <div className={cn(fillsHeight && "lg:absolute lg:inset-0")}>
                    <WikiArticleCard article={featured.page} showUpdated className={cardClassName} />
                </div>
            </div>
        </div>
    );
}

interface WikiFrontPageProps {
    pages: PageOut[];
    onShowAll: () => void;
}

/** The way into the wiki: one big featured section with a bit of everything. */
export function WikiFrontPage({ pages, onShowAll }: WikiFrontPageProps) {
    const featured = useMemo(() => featuredPages(pages, new Date()), [pages]);
    const today = featured.find((spot) => spot.reason === "today");
    const [lead, ...others] = featured.filter((spot) => spot !== today);

    return (
        <section aria-label="Featured" data-slot="wiki-front-page" className="animate-in duration-300 fade-in-0">
            <GroupHeading note="New picks every day">Featured</GroupHeading>
            <div className={GRID}>
                {lead && (
                    <Spot
                        featured={lead}
                        fillsHeight
                        className={LEAD}
                        cardClassName="sm:aspect-video lg:aspect-auto md:[&_h3]:text-3xl xl:[&_h3]:text-4xl md:[&_p]:text-sm"
                    />
                )}
                <div className={SWIPE_ROW}>
                    {others.slice(0, 4).map((spot) => (
                        <Spot key={spot.page.slug} featured={spot} className={BESIDE} />
                    ))}
                </div>
                {today && (
                    <Spot
                        featured={today}
                        className={cn(BELOW, "sm:col-span-2 lg:order-2")}
                        cardClassName="sm:aspect-video lg:aspect-3/2 md:[&_h3]:text-2xl"
                    />
                )}
                <div className={SWIPE_ROW}>
                    {others.slice(4).map((spot, i) => (
                        <Spot
                            key={spot.page.slug}
                            featured={spot}
                            className={cn(BELOW, i === 0 ? "lg:order-1" : "lg:order-3")}
                            cardClassName="lg:aspect-3/2 lg:[&_h3]:text-2xl"
                        />
                    ))}
                </div>
            </div>
            <div className="mt-8 text-center">
                <Button variant="outline" size="lg" className="font-normal" onClick={onShowAll}>
                    See all {pages.length} pages
                </Button>
            </div>
        </section>
    );
}

/** The same shape as the front page, so nothing jumps when it arrives. */
export function WikiFrontPageSkeleton() {
    return (
        <div role="status" aria-label="Loading the wiki">
            <Skeleton className="mb-4 h-7.5 w-32" />
            <div className={GRID}>
                <div className={cn("flex flex-col gap-2", LEAD)}>
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="aspect-4/3 rounded-xl sm:aspect-video lg:aspect-auto lg:flex-1" />
                </div>
                {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className={cn("space-y-2", BESIDE, i > 0 && "max-sm:hidden")}>
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="aspect-4/3 rounded-xl" />
                    </div>
                ))}
            </div>
        </div>
    );
}
