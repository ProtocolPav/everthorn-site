import { StarIcon } from "@phosphor-icons/react";

import { categoryTextColour, getCategory, getVisibleCategories } from "@/components/features/wiki/config/wiki-options.ts";

export interface WikiSection {
    /** A category's slug or "all"; undefined for the front page. */
    slug?: string;
    label: string;
    icon: React.ElementType;
    colour?: string;
}

/**
 * The places in the wiki, as the toolbar lists them. My Drafts has its own
 * button in the heading, so it's only among them while it's open.
 */
export function wikiSections(active?: string): WikiSection[] {
    const categories = getVisibleCategories(true, true, active === "drafts").map((category) => ({
        slug: category.slug,
        label: category.label,
        icon: category.icon!,
        colour: category.slug === "all" ? undefined : categoryTextColour(category),
    }));
    return [{ label: "Featured", icon: StarIcon }, ...categories];
}

/** The section that is open. An address can name one that doesn't exist, which is then shown by its name. */
export function openSection(active?: string): WikiSection {
    const section = wikiSections(active).find(({ slug }) => slug === active);
    return section ?? { slug: active, label: active ?? "", icon: getCategory("all")!.icon! };
}
