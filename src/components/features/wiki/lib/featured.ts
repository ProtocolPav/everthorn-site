import type { PageOut, UserOut } from "@/api/nexuscore/model";
import { hashString } from "@/components/features/wiki/lib/paper-cover.ts";

const DAY = 86_400_000;

/** Why a page is featured. */
export type FeaturedReason = "updated" | "new" | "building" | "finished" | "story" | "today" | "guide" | "archive";

export interface FeaturedPage {
    reason: FeaturedReason;
    page: PageOut;
}

const time = (date: string) => new Date(date).getTime();
const byUpdate = (a: PageOut, b: PageOut) => time(b.updated_at) - time(a.updated_at);
const isIn = (...categories: string[]) => (page: PageOut) => categories.includes(page.category.toLowerCase());
const hasStatus = (status: string) => (page: PageOut) => page.project?.status === status;

/** The same page for everyone all day, and another one tomorrow. New pages rarely change today's. */
function pickOfTheDay(pages: PageOut[], reason: FeaturedReason, now: Date): PageOut | undefined {
    const day = Math.floor(now.getTime() / DAY);
    const rank = (page: PageOut) => hashString(`${day}:${reason}:${page.slug}`);
    return pages.reduce<PageOut | undefined>((best, page) => (best && rank(best) <= rank(page) ? best : page), undefined);
}

/** The quarter of the pages that nobody has touched for the longest. */
function leastRecent(pages: PageOut[]): PageOut[] {
    return [...pages].sort(byUpdate).slice(Math.floor(pages.length * 0.75));
}

const completedOn = (page: PageOut) => page.project?.completed_on ?? "";

/** What each spot looks for, in the order in which they choose. */
const SPOTS: { reason: FeaturedReason; pick: (pages: PageOut[], now: Date) => PageOut | undefined }[] = [
    { reason: "updated", pick: (pages) => [...pages].sort(byUpdate)[0] },
    { reason: "new", pick: (pages) => [...pages].sort((a, b) => time(b.created_at) - time(a.created_at))[0] },
    { reason: "building", pick: (pages) => pages.filter(hasStatus("ongoing")).sort(byUpdate)[0] },
    {
        reason: "finished",
        pick: (pages) => pages.filter(hasStatus("completed")).sort((a, b) => completedOn(b).localeCompare(completedOn(a)))[0],
    },
    { reason: "story", pick: (pages, now) => pickOfTheDay(pages.filter(isIn("lore", "history", "characters")), "story", now) },
    { reason: "guide", pick: (pages, now) => pickOfTheDay(pages.filter(isIn("guides")), "guide", now) },
    { reason: "archive", pick: (pages, now) => pickOfTheDay(leastRecent(pages), "archive", now) },
    { reason: "today", pick: (pages, now) => pickOfTheDay(pages, "today", now) },
];

/**
 * The pages on the front page: one per reason, so it shows a bit of everything
 * instead of whatever was edited last. No page is on it twice. A page with a
 * cover goes first, and a spot that finds nothing gets the next updated page.
 */
export function featuredPages(all: PageOut[], now: Date): FeaturedPage[] {
    const left = new Set(all);
    const withCover = () => [...left].filter((page) => page.cover_image);

    const chosen = SPOTS.map(({ reason, pick }) => {
        const page = pick(withCover(), now) ?? pick([...left], now);
        if (page) left.delete(page);
        return { reason, page };
    });

    return chosen.flatMap(({ reason, page }): FeaturedPage[] => {
        if (page) return [{ reason, page }];
        const next = withCover().sort(byUpdate)[0] ?? [...left].sort(byUpdate)[0];
        if (!next) return [];
        left.delete(next);
        return [{ reason: "updated", page: next }];
    });
}

/** How far back "lately" goes, in days. */
export const LATELY = 30;

export interface WikiStats {
    pages: number;
    /** Everyone who started a page. */
    writers: number;
    /** Every time a page was saved. */
    edits: number;
    lately: {
        /** Pages that were started. */
        added: number;
        /** Older pages that were edited. */
        updated: number;
        /** Who did that, whoever wrote last first. The API only tells who edited a page last. */
        people: UserOut[];
    };
}

export function wikiStats(all: PageOut[], now: Date): WikiStats {
    const isLately = (date: string) => now.getTime() - time(date) < LATELY * DAY;
    const added = all.filter((page) => isLately(page.created_at));
    const touched = all.filter((page) => isLately(page.updated_at)).sort(byUpdate);

    const people = new Map<number, UserOut>();
    for (const user of [...touched.map((page) => page.content.edited_by), ...added.map((page) => page.author)]) {
        if (!people.has(user.thorny_id)) people.set(user.thorny_id, user);
    }

    return {
        pages: all.length,
        writers: new Set(all.map((page) => page.author.thorny_id)).size,
        edits: all.reduce((sum, page) => sum + page.content.version, 0),
        lately: {
            added: added.length,
            updated: touched.filter((page) => !isLately(page.created_at)).length,
            people: [...people.values()],
        },
    };
}
