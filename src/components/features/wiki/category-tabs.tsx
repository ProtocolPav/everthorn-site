import { useEffect, useRef } from "react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils.ts";
import { wikiSections } from "@/components/features/wiki/lib/sections.ts";

export interface WikiSectionsProps {
    /** A category's slug, "all" or "drafts"; undefined on the front page. */
    active?: string;
    /** Undefined is the front page. */
    onChoose: (section?: string) => void;
    /** Pages per category; undefined while they load. */
    counts?: Record<string, number>;
}

/**
 * The wiki's sections in a row, for screens with room for all of them. Smaller
 * ones have `WikiSectionPicker`. Only the open one says how many pages it has,
 * and one without pages is dimmed.
 */
export function WikiCategoryTabs({ active, onChoose, counts }: WikiSectionsProps) {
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
            className="relative flex min-w-0 flex-1 gap-1 overflow-x-auto mask-[linear-gradient(to_right,black_calc(100%-1rem),transparent)] pr-4 [scrollbar-width:none] max-lg:hidden"
        >
            {wikiSections(active).map(({ slug, label, icon: Icon, colour }) => {
                const isActive = slug === active;
                const count = slug && counts && slug !== "drafts" ? (counts[slug] ?? 0) : undefined;

                return (
                    <button
                        key={label}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChoose(slug)}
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
                        <span className={cn("flex items-center gap-1.5", count === 0 && !isActive && "opacity-50")}>
                            <Icon
                                weight={isActive ? "fill" : "regular"}
                                className={cn("size-4 transition-transform group-hover:scale-110", colour)}
                            />
                            {label}
                        </span>
                        {isActive && count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
                    </button>
                );
            })}
        </div>
    );
}
