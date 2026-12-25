import type { StatusEnum } from "@/api/nexuscore/model";
import { PROJECT_STATUS_LABEL } from "@/lib/projects.ts";
import { DEFAULT_WIKI_SORT, WIKI_SORT_OPTIONS, type WikiSort } from "@/components/features/wiki/config/wiki-options.ts";

/**
 * How the wiki is being browsed, as it stands in the page's address. An empty
 * one is the front page; anything else is a list of pages.
 */
export interface WikiView {
    /** A category's slug, "all" or "drafts". */
    category?: string;
    query?: string;
    /** Only projects with this status, so the category is always projects. */
    status?: StatusEnum;
    /** Only pages with all of these tags. */
    tags?: string[];
    sortBy?: "created_at" | "title" | "updated_at";
    sortOrder?: "asc" | "desc";
}

const STORAGE_KEY = "wiki-view";

function text(value: unknown): string | undefined {
    // The router reads ?query=2025 as a number
    return typeof value === "string" || typeof value === "number" ? String(value).trim() || undefined : undefined;
}

function sortParams(sort: WikiSort): Pick<WikiView, "sortBy" | "sortOrder"> {
    if (sort === DEFAULT_WIKI_SORT) return {};
    const option = WIKI_SORT_OPTIONS.find((o) => o.value === sort);
    return { sortBy: option?.sortBy, sortOrder: option?.sortOrder };
}

/** The chosen order; recently updated unless the address says otherwise. */
export function viewSort(view: WikiView): WikiSort {
    const sameField = WIKI_SORT_OPTIONS.filter((o) => o.sortBy === view.sortBy);
    return (sameField.find((o) => o.sortOrder === view.sortOrder) ?? sameField[0])?.value ?? DEFAULT_WIKI_SORT;
}

export function isFrontPage(view: WikiView): boolean {
    return Object.keys(view).length === 0;
}

/**
 * Reads a view from an address or from storage, dropping what isn't understood
 * and the default order. The front page has no search, filters or order, so any
 * of those lists all pages.
 */
export function parseWikiView(input: Record<string, unknown>): WikiView {
    const statusName = text(input.status);
    const status = statusName && statusName in PROJECT_STATUS_LABEL ? (statusName as StatusEnum) : undefined;
    // Only projects have a status
    const category = status ? "projects" : text(input.category);
    const tags = (Array.isArray(input.tags) ? input.tags : [input.tags]).map(text).filter((tag) => tag !== undefined);
    const view: WikiView = {
        category,
        query: text(input.query),
        status,
        tags: tags.length > 0 ? tags : undefined,
        ...sortParams(viewSort(input as WikiView)),
    };
    const known: WikiView = Object.fromEntries(Object.entries(view).filter(([, value]) => value !== undefined));
    return isFrontPage(known) || known.category ? known : { ...known, category: "all" };
}

/** The same pages in another order. The front page has its own, so choosing one there lists all pages. */
export function withSort(view: WikiView, sort: WikiSort): WikiView {
    return parseWikiView({ category: "all", ...view, sortBy: undefined, sortOrder: undefined, ...sortParams(sort) });
}

/** Keeps the view for this browser tab, so every way back to the wiki finds it as it was left. */
export function rememberWikiView(view: WikiView): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(view));
    } catch {
        // Storage can be blocked. The address still has the view.
    }
}

function recallWikiView(): WikiView {
    try {
        const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
        return saved && typeof saved === "object" ? parseWikiView(saved as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

/**
 * What to show instead of `view`, or null when it is fine as it is. A plain link
 * to the wiki brings back the last view. A link to a category or a tag shows
 * just that, in the order chosen before.
 */
export function restoredView(view: WikiView): WikiView | null {
    const last = recallWikiView();
    if (isFrontPage(view)) return isFrontPage(last) ? null : last;
    if (view.sortBy || !last.sortBy) return null;
    return { ...view, sortBy: last.sortBy, sortOrder: last.sortOrder };
}
