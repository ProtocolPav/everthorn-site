// @/config/wiki-options.ts
import {
    ScrollIcon,
    MapPinIcon,
    SwordIcon,
    BookOpenIcon,
    UsersThreeIcon,
    ListDashesIcon,
    CastleTurretIcon,
    NotePencilIcon, ClockIcon, SortDescendingIcon, SortAscendingIcon,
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
        clientOnly: true,
    },
    {
        slug: "lore",
        value: "lore",
        label: "Lore",
        icon: ScrollIcon,
        hue: 38,
    },
    {
        slug: "history",
        value: "history",
        label: "History",
        icon: BookOpenIcon,
        hue: 220,
    },
    {
        slug: "characters",
        value: "characters",
        label: "Characters",
        icon: UsersThreeIcon,
        hue: 340,
    },
    {
        slug: "locations",
        value: "locations",
        label: "Locations",
        icon: MapPinIcon,
        hue: 185,
    },
    {
        slug: "projects",
        value: "projects",
        label: "Projects",
        icon: CastleTurretIcon,
        hue: 155,
        adminOnly: true,
    },
    {
        slug: "guides",
        value: "guides",
        label: "Guides",
        icon: SwordIcon,
        hue: 270,
    },
    {
        slug: "drafts",
        value: "drafts",
        label: "My Drafts",
        icon: NotePencilIcon,
        hue: 45,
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

// ── Sort Options ────────────────────────────────────────────────────

export interface SortOption extends SeamlessSelectOption {
    sortBy: "created_at" | "title" | "updated_at";
    sortOrder: "asc" | "desc";
}

export const WIKI_SORT_OPTIONS: SortOption[] = [
    {
        value: "newest",
        label: "Newest First",
        sortBy: "created_at",
        sortOrder: "desc",
        icon: SortDescendingIcon
    },
    {
        value: "oldest",
        label: "Oldest First",
        sortBy: "created_at",
        sortOrder: "asc",
        icon: SortAscendingIcon
    },
    {
        value: "updated",
        label: "Recently Updated",
        sortBy: "updated_at",
        sortOrder: "desc",
        icon: ClockIcon
    },
];
