import { useEffect, useRef } from "react";
import { BooksIcon } from "@phosphor-icons/react";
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
    /** For a tab that is only an icon. */
    label?: string;
    children?: React.ReactNode;
}

function Tab({ isActive, onClick, icon: Icon, iconClassName, label, children }: TabProps) {
    return (
        <button
            type="button"
            aria-pressed={isActive}
            aria-label={label}
            title={label}
            onClick={onClick}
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
                className={cn("size-4 transition-transform group-hover:scale-110", iconClassName)}
            />
            {children}
        </button>
    );
}

/** The front page, then the wiki's sections with how many pages each has. On a narrow screen the row scrolls sideways. */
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
            className="relative -mx-5 flex max-w-[100vw] gap-1 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:max-w-full md:px-0"
        >
            <Tab isActive={!active} onClick={onFrontPage} icon={BooksIcon} iconClassName="size-4.5" label="Front page" />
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
                        {count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
                    </Tab>
                );
            })}
        </div>
    );
}
