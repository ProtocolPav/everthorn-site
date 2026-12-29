// @/config/wiki-options.ts
import {
    ScrollIcon,
    MapPinIcon,
    SwordIcon,
    BookOpenIcon,
    UsersThreeIcon,
    ListDashesIcon,
    CastleTurretIcon,
    NotePencilIcon, ClockIcon, SortDescendingIcon, SortAscendingIcon, TextAaIcon,
} from "@phosphor-icons/react";
import type { SeamlessSelectOption } from "@/components/common/seamless-select";

// ── Categories ──────────────────────────────────────────────────────

/**
 * A wiki category.
 * Extends SeamlessSelectOption so it can be passed directly to <SeamlessSelect>.
 *
 * adminOnly: when true the category is only visible / selectable by CMs/Owners.
 * clientOnly: when true the category is a UI-only filter (not sent to the API as a category param).
 */
export interface CategoryOption extends SeamlessSelectOption {
    /** The URL-safe identifier (also used as the filter value). */
    slug: string;
    /** HSL hue for the fallback cover gradient. */
    hue: number;
    /**
     * The category's tag colour, in the public tint (see docs/design/public.md):
     * 15% background, dark text in light mode and light text in dark mode.
     */
    tint: string;
    /** When true, only admins (CM / Owner) can see and assign this category. */
    adminOnly?: boolean;
    /** When true, this is a UI-only filter tab, not an assignable category. */
    clientOnly?: boolean;
}

const WIKI_CATEGORIES: CategoryOption[] = [
    {
        slug: "all",
        value: "all",
        label: "All",
        icon: ListDashesIcon,
        hue: 240,
        tint: "bg-muted text-muted-foreground",
        clientOnly: true,
    },
    {
        slug: "projects",
        value: "projects",
        label: "Projects",
        icon: CastleTurretIcon,
        hue: 155,
        tint: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        adminOnly: true,
    },
    {
        slug: "lore",
        value: "lore",
        label: "Lore",
        icon: ScrollIcon,
        hue: 38,
        tint: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    },
    {
        slug: "history",
        value: "history",
        label: "History",
        icon: BookOpenIcon,
        hue: 220,
        tint: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    },
    {
        slug: "characters",
        value: "characters",
        label: "Characters",
        icon: UsersThreeIcon,
        hue: 340,
        tint: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    },
    {
        slug: "locations",
        value: "locations",
        label: "Locations",
        icon: MapPinIcon,
        hue: 185,
        tint: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
    },
    {
        slug: "guides",
        value: "guides",
        label: "Guides",
        icon: SwordIcon,
        hue: 270,
        tint: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    },
    {
        slug: "drafts",
        value: "drafts",
        label: "My Drafts",
        icon: NotePencilIcon,
        hue: 45,
        tint: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
        clientOnly: true,
    },
];

// ── Helpers ─────────────────────────────────────────────────────────

const categoryBySlug = new Map(WIKI_CATEGORIES.map((c) => [c.slug, c]));

/**
 * Returns the subset of categories a given user may see/use.
 *
 * @param isAdmin      true when the current user is a CM or Owner.
 * @param includeAll   include the "all" meta-entry (default true).
 * @param includeDrafts  include the "drafts" client-only tab (default false — pass thornyId to enable).
 */
export function getVisibleCategories(
    isAdmin: boolean,
    includeAll = true,
    includeDrafts = false,
): CategoryOption[] {
    return WIKI_CATEGORIES.filter((c) => {
        if (c.slug === "all" && !includeAll) return false;
        if (c.slug === "drafts" && !includeDrafts) return false;
        if (c.adminOnly && !isAdmin) return false;
        return true;
    });
}

/**
 * Returns assignable categories only — excludes clientOnly entries like "all" and "drafts".
 */
export function getAssignableCategories(isAdmin: boolean): CategoryOption[] {
    return WIKI_CATEGORIES.filter(
        (c) => !c.clientOnly && (!c.adminOnly || isAdmin)
    );
}

/** A page's category option, for its label and icon; undefined for an unknown category. */
export function getCategory(category: string): CategoryOption | undefined {
    return categoryBySlug.get(category.toLowerCase());
}

/** Only the text colour of a category's tint, for an icon without a chip behind it. */
export function categoryTextColour(category: CategoryOption): string {
    return category.tint.split(" ").filter((name) => name.includes("text-")).join(" ");
}

// ── Sort Options ────────────────────────────────────────────────────

export type WikiSort = "updated" | "newest" | "oldest" | "title";

export const DEFAULT_WIKI_SORT: WikiSort = "updated";

interface SortOption extends SeamlessSelectOption {
    value: WikiSort;
    sortBy: "created_at" | "title" | "updated_at";
    sortOrder: "asc" | "desc";
}

export const WIKI_SORT_OPTIONS: SortOption[] = [
    { value: "updated", label: "Recently updated", sortBy: "updated_at", sortOrder: "desc", icon: ClockIcon },
    { value: "newest", label: "Newest first", sortBy: "created_at", sortOrder: "desc", icon: SortDescendingIcon },
    { value: "oldest", label: "Oldest first", sortBy: "created_at", sortOrder: "asc", icon: SortAscendingIcon },
    { value: "title", label: "A to Z", sortBy: "title", sortOrder: "asc", icon: TextAaIcon },
];
