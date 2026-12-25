import { useEffect, useRef } from "react";
import { StarIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils.ts";
import { categoryTextColour, getVisibleCategories } from "@/components/features/wiki/config/wiki-options.ts";

interface WikiCategoryTabsProps {
    /** A category's slug, "all" or "drafts"; undefined on the front page. */
    active?: string;
    onChange: (category: string) => void;
    onFrontPage: () => void;
    /** Pages per category; undefined while they load. */
    counts?: Record<string, number>;
    /** Drafts are for members. */
    showDrafts: boolean;
}

interface TabProps {
    isActive: boolean;
    onClick: () => void;
    icon: React.ElementType;
    iconClassName?: string;
    children: React.ReactNode;
}

function Tab({ isActive, onClick, icon: Icon, iconClassName, children }: TabProps) {
    return (
        <button
            type="button"
            aria-pressed={isActive}
            onClick={onClick}
            className={cn(
                "group relative isolate flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap md:h-9 outline-none transition-[color,scale] active:scale-97 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset",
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
                className={cn("size-4 transition-transform group-hover:scale-110", iconClassName)}
            />
            {children}
        </button>
    );
}

/** The front page, then the wiki's sections with how many pages each has. When there is no room for all, the row scrolls sideways under a fading edge. */
export function WikiCategoryTabs({ active, onChange, onFrontPage, counts, showDrafts }: WikiCategoryTabsProps) {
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
            className="relative -ml-5 flex min-w-0 flex-1 gap-1 overflow-x-auto mask-[linear-gradient(to_right,black_calc(100%-2rem),transparent)] pr-8 pl-5 [scrollbar-width:none] md:ml-0 md:pl-0"
        >
            <Tab isActive={!active} onClick={onFrontPage} icon={StarIcon}>
                Featured
            </Tab>
            {getVisibleCategories(true, true, showDrafts).map((category) => {
                const count = category.slug === "drafts" ? undefined : counts && (counts[category.slug] ?? 0);

                return (
                    <Tab
                        key={category.slug}
                        isActive={category.slug === active}
                        onClick={() => onChange(category.slug)}
                        icon={category.icon!}
                        iconClassName={category.slug === "all" ? undefined : categoryTextColour(category)}
                    >
                        {category.label}
                        {count !== undefined && <span className={cn("text-xs text-muted-foreground tabular-nums", count === 0 && "opacity-50")}>{count}</span>}
                    </Tab>
                );
            })}
        </div>
    );
}
