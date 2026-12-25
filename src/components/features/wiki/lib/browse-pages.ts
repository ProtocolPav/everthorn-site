import { differenceInCalendarDays, differenceInCalendarMonths, formatDate, isSameMonth } from "date-fns";

import type { PageOut, UserOut } from "@/api/nexuscore/model";
import type { WikiSort } from "@/components/features/wiki/config/wiki-options.ts";
import { viewSort, type WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

/** Lower case without accents or apostrophes, so "caedarns" finds "Caedarn's Keep". */
function plain(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f'’`]/g, "").toLowerCase();
}

function words(text: string): string[] {
    return plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function names(user: UserOut): (string | null)[] {
    return [user.username, user.gamertag, user.whitelist];
}

function searchText(page: PageOut): string {
    const people = [...names(page.author), ...(page.project ? names(page.project.owner) : [])];
    return plain([page.title, page.summary, ...page.tags, ...people].filter(Boolean).join(" \n "));
}

/** Whether two words differ by no more than `limit` typed letters: one wrong, missing or extra each. */
function isNearly(a: string, b: string, limit: number): boolean {
    if (Math.abs(a.length - b.length) > limit) return false;
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        row = next;
    }
    return row[b.length] <= limit;
}

/**
 * Pages with every word of the query in their title, summary, tags or people.
 * Pages named after it come first. When there are none, titles that are a typo
 * away.
 */
export function searchPages(pages: PageOut[], query: string): PageOut[] {
    const wanted = words(query);
    if (wanted.length === 0) return pages;

    const found = pages.filter((page) => {
        const text = searchText(page);
        return wanted.every((word) => text.includes(word));
    });
    if (found.length > 0) {
        const inTitle = (page: PageOut) => wanted.every((word) => plain(page.title).includes(word));
        return [...found.filter(inTitle), ...found.filter((page) => !inTitle(page))];
    }

    return pages.filter((page) => {
        const title = words(page.title);
        return wanted.every((word) =>
            title.some((other) => other.includes(word) || (word.length >= 4 && isNearly(word, other, word.length >= 7 ? 2 : 1))),
        );
    });
}

const time = (date: string) => new Date(date).getTime();

const COMPARE: Record<WikiSort, (a: PageOut, b: PageOut) => number> = {
    updated: (a, b) => time(b.updated_at) - time(a.updated_at),
    newest: (a, b) => time(b.created_at) - time(a.created_at),
    oldest: (a, b) => time(a.created_at) - time(b.created_at),
    title: (a, b) => a.title.trim().localeCompare(b.title.trim()),
};

/** Tags are typed by hand: "The End" and "the end " are the same one. */
function tagKey(tag: string): string {
    return tag.trim().toLowerCase();
}

export function isSameTag(a: string, b: string): boolean {
    return tagKey(a) === tagKey(b);
}

function hasTags(page: PageOut, tags: string[] = []): boolean {
    return tags.every((tag) => page.tags.some((other) => isSameTag(tag, other)));
}

export interface TagCount {
    tag: string;
    count: number;
}

function countTags(pages: PageOut[]): TagCount[] {
    const counts = new Map<string, TagCount>();
    for (const page of pages) {
        for (const key of new Set(page.tags.map(tagKey))) {
            if (!key) continue;
            const known = counts.get(key);
            if (known) known.count++;
            else counts.set(key, { tag: page.tags.find((tag) => tagKey(tag) === key)!.trim(), count: 1 });
        }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

function countBy(pages: PageOut[], key: (page: PageOut) => string | undefined): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const page of pages) {
        const name = key(page);
        if (name) counts[name] = (counts[name] ?? 0) + 1;
    }
    return counts;
}

export interface BrowsedWiki {
    /** The pages to show, in order. */
    pages: PageOut[];
    /**
     * How many pages each choice would show. Choosing a category lets go of the status, so that doesn't count here.
     * `all` is every category.
     */
    categories: Record<string, number>;
    statuses: Record<string, number>;
    tags: TagCount[];
}

const categoryOf = (page: PageOut) => page.category.toLowerCase();

export function browseWiki(all: PageOut[], view: WikiView): BrowsedWiki {
    const sorted = [...all].sort(COMPARE[viewSort(view)]);
    const matching = searchPages(sorted, view.query ?? "").filter((page) => hasTags(page, view.tags));

    const inCategory = (page: PageOut) => !view.category || view.category === "all" || categoryOf(page) === view.category;
    const withStatus = (page: PageOut) => !view.status || page.project?.status === view.status;
    const pages = matching.filter((page) => inCategory(page) && withStatus(page));

    return {
        pages,
        categories: { ...countBy(matching, categoryOf), all: matching.length },
        statuses: countBy(matching, (page) => page.project?.status),
        tags: countTags(pages),
    };
}

/** How many pages the front page features: a big one and four beside it. */
const FEATURED = 5;
/** Cards on a shelf: one row on a wide screen. */
const ON_SHELF = 4;

export interface FrontPage {
    featured: PageOut[];
    /** The latest pages of every category that has more than what is featured, the most recently updated one first. */
    shelves: { category: string; pages: PageOut[]; count: number }[];
}

/** The front page: what was updated last, then a shelf per category. No page is on it twice. */
export function frontPage(all: PageOut[]): FrontPage {
    const sorted = [...all].sort(COMPARE.updated);
    // The featured pages are shown big, so they need a picture. Without enough of those, the rest fills up.
    const featured = [...sorted.filter((page) => page.cover_image), ...sorted.filter((page) => !page.cover_image)].slice(0, FEATURED);

    const shelves = new Map<string, PageOut[]>();
    for (const page of sorted) {
        if (featured.includes(page)) continue;
        const category = categoryOf(page);
        shelves.set(category, [...(shelves.get(category) ?? []), page]);
    }

    const counts = countBy(all, categoryOf);
    return {
        featured,
        shelves: [...shelves].map(([category, pages]) => ({ category, pages: pages.slice(0, ON_SHELF), count: counts[category] })),
    };
}

export interface PageGroup {
    label: string;
    pages: PageOut[];
}

/** "Today", "Yesterday", "Earlier this week", then months for half a year, then years. */
export function periodLabel(date: Date, now: Date): string {
    const days = differenceInCalendarDays(now, date);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return "Earlier this week";
    if (isSameMonth(date, now)) return "Earlier this month";
    if (differenceInCalendarMonths(now, date) < 6) {
        return formatDate(date, date.getFullYear() === now.getFullYear() ? "MMMM" : "MMMM y");
    }
    return date.getFullYear() === now.getFullYear() ? `Earlier in ${formatDate(date, "y")}` : formatDate(date, "y");
}

/** Sorted pages under the days they were updated or written. By title there are no days, so it is one group. */
export function groupPages(pages: PageOut[], sort: WikiSort, now: Date): PageGroup[] {
    if (sort === "title") return pages.length > 0 ? [{ label: "A to Z", pages }] : [];

    const groups: PageGroup[] = [];
    for (const page of pages) {
        const label = periodLabel(new Date(sort === "updated" ? page.updated_at : page.created_at), now);
        const last = groups.at(-1);
        if (last?.label === label) last.pages.push(page);
        else groups.push({ label, pages: [page] });
    }
    return groups;
}
