import { useEffect, useRef } from "react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils.ts";
import { categoryTextColour, getVisibleCategories } from "@/components/features/wiki/config/wiki-options.ts";

interface WikiCategoryTabsProps {
    /** A category's slug, or "all". */
    active: string;
    onChange: (category: string) => void;
    /** Pages per category; undefined while they load. */
    counts?: Record<string, number>;
    /** Drafts are for members. */
    showDrafts: boolean;
}

/** The wiki's sections with how many pages each has. On a narrow screen the row scrolls sideways. */
export function WikiCategoryTabs({ active, onChange, counts, showDrafts }: WikiCategoryTabsProps) {
    const row = useRef<HTMLDivElement>(null);

    // Only moves the row: scrollIntoView would move the page along with it
    useEffect(() => {
        const tab = row.current?.querySelector<HTMLElement>("[aria-pressed=true]");
        if (!row.current || !tab) return;
        row.current.scrollTo({ left: tab.offsetLeft - (row.current.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    }, [active]);

    return (
        <div
            ref={row}
            role="group"
            aria-label="Sections"
            data-slot="wiki-category-tabs"
            className="relative -mx-5 flex max-w-[100vw] gap-1 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:max-w-full md:px-0"
        >
            {getVisibleCategories(true, true, showDrafts).map((category) => {
                const Icon = category.icon!;
                const isActive = category.slug === active;
                const count = category.slug === "drafts" ? undefined : counts && (counts[category.slug] ?? 0);

                return (
                    <button
                        key={category.slug}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange(category.slug)}
                        className={cn(
                            "group relative isolate flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap outline-none transition-[color,scale] active:scale-97 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset",
                            isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {isActive && (
                            <motion.span
                                layoutId="wiki-category"
                                className="absolute inset-0 -z-10 rounded-md bg-row-live"
                                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                            />
                        )}
                        <Icon
                            weight={isActive ? "fill" : "regular"}
                            className={cn("size-4 transition-transform group-hover:scale-110", category.slug !== "all" && categoryTextColour(category))}
                        />
                        {category.label}
                        {count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
                    </button>
                );
            })}
        </div>
    );
}
