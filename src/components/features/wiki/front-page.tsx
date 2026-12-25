import { useMemo } from "react";
import {
    ArchiveIcon,
    BooksIcon,
    CalendarStarIcon,
    ChartBarIcon,
    CompassIcon,
    FeatherIcon,
    HammerIcon,
    SealCheckIcon,
    SparkleIcon,
    TrendUpIcon,
} from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { AvatarGroup } from "@/components/ui/avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { WikiArticleCard } from "@/components/features/wiki/article-card.tsx";
import { categoryTextColour, getAssignableCategories } from "@/components/features/wiki/config/wiki-options.ts";
import { GroupHeading } from "@/components/features/wiki/group-heading.tsx";
import { type FeaturedPage, type FeaturedReason, featuredPages, LATELY, type WikiStats, wikiStats } from "@/components/features/wiki/lib/featured.ts";
import { DiscordAvatar } from "@/components/features/wiki/page-people.tsx";

const REASONS: Record<FeaturedReason, { label: string; icon: React.ElementType }> = {
    updated: { label: "Fresh ink", icon: FeatherIcon },
    new: { label: "Newest page", icon: SparkleIcon },
    building: { label: "Being built", icon: HammerIcon },
    finished: { label: "Latest finished build", icon: SealCheckIcon },
    story: { label: "Today's story", icon: BooksIcon },
    guide: { label: "Good to know", icon: CompassIcon },
    archive: { label: "From the archives", icon: ArchiveIcon },
    today: { label: "Page of the day", icon: CalendarStarIcon },
};

/** On phones a row of cards is swiped sideways, with the next one peeking in. Wider, its cards join the grid around it. */
const SWIPE_ROW =
    "max-sm:-mx-5 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:gap-4 max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none] max-sm:*:w-[78%] max-sm:*:shrink-0 max-sm:*:snap-start sm:contents";

interface SpotProps {
    icon: React.ElementType;
    label: string;
    className?: string;
    children: React.ReactNode;
}

/** One spot in the featured section, with a line above it that says why it's there. */
function Spot({ icon: Icon, label, className, children }: SpotProps) {
    return (
        <div data-slot="featured-spot" className={cn("flex min-w-0 flex-col gap-2", className)}>
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <Icon weight="duotone" className="size-4 shrink-0 text-[oklch(0.44_0.14_52)] dark:text-[oklch(0.80_0.08_65)]" />
                <span className="truncate">{label}</span>
            </p>
            {children}
        </div>
    );
}

function FeaturedCard({ featured, isBig, className }: { featured: FeaturedPage; isBig?: boolean; className?: string }) {
    const card = (
        <WikiArticleCard
            article={featured.page}
            showUpdated
            className={cn(isBig && "md:[&_h3]:text-3xl md:[&_p]:text-sm lg:aspect-auto")}
        />
    );

    return (
        <Spot {...REASONS[featured.reason]} className={className}>
            {/* A big card is as high as the two beside it, whatever its cover's own size */}
            {isBig ? (
                <div className="lg:relative lg:flex-1">
                    <div className="lg:absolute lg:inset-0">{card}</div>
                </div>
            ) : (
                <div>{card}</div>
            )}
        </Spot>
    );
}

function Figure({ value, children }: { value: number; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dd className="font-almendra text-4xl leading-none tabular-nums xl:text-5xl">{value.toLocaleString("en")}</dd>
            <dt className="mt-1 text-xs leading-snug text-muted-foreground">{children}</dt>
        </div>
    );
}

const STATS_TILE = "flex flex-1 flex-col justify-between gap-5 rounded-xl border bg-card p-4 xl:p-5";
const plural = (count: number, one: string, more = `${one}s`) => (count === 1 ? one : more);

function LatelyTile({ lately }: { lately: WikiStats["lately"] }) {
    const shown = lately.people.slice(0, 6);

    return (
        <div className={STATS_TILE}>
            <dl className="grid grid-cols-2 gap-3">
                <Figure value={lately.added}>new {plural(lately.added, "page")}</Figure>
                <Figure value={lately.updated}>older {plural(lately.updated, "page")} updated</Figure>
            </dl>
            {shown.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                    <AvatarGroup className="-space-x-1 *:data-[slot=avatar]:ring-card">
                        {shown.map((user) => (
                            <DiscordAvatar key={user.thorny_id} user={user} />
                        ))}
                    </AvatarGroup>
                    by {lately.people.length} {plural(lately.people.length, "person", "people")}
                </div>
            )}
        </div>
    );
}

function LibraryTile({ stats, pages }: { stats: WikiStats; pages: PageOut[] }) {
    const sections = getAssignableCategories(true)
        .map((category) => ({ category: { ...category, icon: category.icon! }, count: pages.filter((page) => page.category.toLowerCase() === category.slug).length }))
        .filter(({ count }) => count > 0);

    return (
        <div className={STATS_TILE}>
            <dl className="flex justify-between gap-3">
                <Figure value={stats.pages}>{plural(stats.pages, "page")}</Figure>
                <Figure value={stats.writers}>{plural(stats.writers, "writer")}</Figure>
                <Figure value={stats.edits}>{plural(stats.edits, "edit")}</Figure>
            </dl>
            <div>
                <div aria-hidden className="flex h-2 gap-0.5">
                    {sections.map(({ category, count }) => (
                        <span
                            key={category.slug}
                            style={{ flexGrow: count }}
                            className={cn("min-w-1.5 basis-0 rounded-full bg-current", categoryTextColour(category))}
                        />
                    ))}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    {sections.map(({ category, count }) => (
                        <li key={category.slug} title={category.label} className="flex items-center gap-1">
                            <category.icon aria-hidden className={cn("size-3.5", categoryTextColour(category))} />
                            <span className="sr-only">{category.label}</span>
                            {count}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

interface WikiFrontPageProps {
    pages: PageOut[];
    onShowAll: () => void;
}

/** The way into the wiki: one big featured section with a bit of everything, and what happened in it lately. */
export function WikiFrontPage({ pages, onShowAll }: WikiFrontPageProps) {
    const { featured, stats } = useMemo(() => {
        const now = new Date();
        return { featured: featuredPages(pages, now), stats: wikiStats(pages, now) };
    }, [pages]);
    const today = featured.find((spot) => spot.reason === "today");
    const [lead, ...others] = featured.filter((spot) => spot !== today);

    return (
        <section aria-label="Featured" data-slot="wiki-front-page" className="animate-in duration-300 fade-in-0">
            <GroupHeading note="New picks every day">Featured</GroupHeading>
            <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
                {lead && <FeaturedCard featured={lead} isBig className="sm:col-span-2 lg:row-span-2" />}
                <div className={SWIPE_ROW}>
                    {others.slice(0, 4).map((spot) => (
                        <FeaturedCard key={spot.page.slug} featured={spot} />
                    ))}
                </div>
                <Spot icon={TrendUpIcon} label={`The last ${LATELY} days`} className="lg:col-start-1 lg:row-start-3">
                    <LatelyTile lately={stats.lately} />
                </Spot>
                <Spot icon={ChartBarIcon} label="The whole library" className="lg:col-start-1 lg:row-start-4">
                    <LibraryTile stats={stats} pages={pages} />
                </Spot>
                {today && <FeaturedCard featured={today} isBig className="sm:col-span-2 lg:col-start-2 lg:row-span-2 lg:row-start-3" />}
                <div className={SWIPE_ROW}>
                    {others.slice(4).map((spot) => (
                        <FeaturedCard key={spot.page.slug} featured={spot} />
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
