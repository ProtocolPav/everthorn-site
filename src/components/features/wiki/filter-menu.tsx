import { FunnelSimpleIcon } from "@phosphor-icons/react";

import type { StatusEnum } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { PROJECT_STATUS_LABEL } from "@/lib/projects.ts";
import { Button } from "@/components/ui/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { Sheet, SheetClose, SheetTrigger } from "@/components/ui/sheet.tsx";
import { WikiBottomSheet } from "@/components/features/wiki/bottom-sheet.tsx";
import { WIKI_SORT_OPTIONS, type WikiSort } from "@/components/features/wiki/config/wiki-options.ts";
import { isSameTag, type BrowsedWiki } from "@/components/features/wiki/lib/browse-pages.ts";
import { isFrontPage, type WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

interface WikiFilterMenuProps {
    view: WikiView;
    wiki?: BrowsedWiki;
    onFilter: (change: Pick<WikiView, "status" | "tags">) => void;
    sort: WikiSort;
    onSortChange: (sort: WikiSort) => void;
}

/** The order a project goes through them. */
const STATUSES: StatusEnum[] = ["pending", "ongoing", "completed", "abandoned"];

/** A tag on one page only narrows nothing down, and the search finds it too. */
const MIN_TAGGED = 2;

function Choice({ isOn, count, onClick, children }: { isOn: boolean; count?: number; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={isOn}
            onClick={onClick}
            className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] max-lg:h-10 max-lg:px-3.5 max-lg:text-sm outline-none transition-[background-color,color,scale] active:scale-97 focus-visible:ring-2 focus-visible:ring-ring/60",
                isOn ? "bg-primary text-primary-foreground" : "bg-row-live text-foreground/85 hover:bg-muted hover:text-foreground",
            )}
        >
            {children}
            {count !== undefined && <span className="text-xs tabular-nums opacity-60">{count}</span>}
        </button>
    );
}

function Choices({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2.5">
            <h3 className="font-almendra text-lg leading-none font-normal [word-spacing:0.1em]">{title}</h3>
            <div className="flex flex-wrap gap-1.5 max-lg:gap-2">{children}</div>
        </section>
    );
}

/** The order is only here when the toolbar has no room for its own menu. */
function FilterChoices({ view, wiki, onFilter, sort, onSortChange }: WikiFilterMenuProps) {
    const active = view.tags ?? [];
    const isActive = (tag: string) => active.some((other) => isSameTag(tag, other));
    const tags = wiki?.tags.filter(({ tag, count }) => count >= MIN_TAGGED || isActive(tag)) ?? [];

    const toggleTag = (tag: string) =>
        onFilter({ tags: isActive(tag) ? active.filter((other) => !isSameTag(tag, other)) : [...active, tag] });

    return (
        <>
            <div className="xl:hidden">
                <Choices title="Order">
                    {WIKI_SORT_OPTIONS.map(({ value, label }) => (
                        <Choice key={value} isOn={sort === value} onClick={() => onSortChange(value)}>
                            {label}
                        </Choice>
                    ))}
                </Choices>
            </div>
            <Choices title="Project status">
                {STATUSES.map((status) => (
                    <Choice
                        key={status}
                        isOn={view.status === status}
                        count={wiki?.statuses[status] ?? 0}
                        onClick={() => onFilter({ status: view.status === status ? undefined : status })}
                    >
                        {PROJECT_STATUS_LABEL[status]}
                    </Choice>
                ))}
            </Choices>
            {tags.length > 0 && (
                <Choices title="Tags">
                    {tags.map(({ tag, count }) => (
                        <Choice key={tag} isOn={isActive(tag)} count={count} onClick={() => toggleTag(tag)}>
                            {tag}
                        </Choice>
                    ))}
                </Choices>
            )}
        </>
    );
}

function FilterButton({ chosen, className, ...props }: React.ComponentProps<typeof Button> & { chosen: number }) {
    return (
        <Button variant="outline" className={cn("relative font-normal", className)} {...props}>
            <FunnelSimpleIcon />
            <span className="max-md:sr-only">Filter</span>
            <span className="sr-only xl:hidden">and order</span>
            {chosen > 0 && (
                <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[11px] text-primary-foreground tabular-nums max-md:absolute max-md:-top-1.5 max-md:-right-1.5">
                    {chosen}
                </span>
            )}
        </Button>
    );
}

/**
 * Narrowing down further than a section: by a project's status and by tags. It
 * opens under its button on a desktop, and from the bottom on smaller screens.
 */
export function WikiFilterMenu({ found, ...props }: WikiFilterMenuProps & { /** Pages in the list; undefined while it loads. */ found?: number }) {
    const { view } = props;
    const chosen = (view.tags?.length ?? 0) + (view.status ? 1 : 0);

    return (
        <>
            <Popover>
                <PopoverTrigger asChild>
                    <FilterButton chosen={chosen} className="max-lg:hidden" />
                </PopoverTrigger>
                <PopoverContent align="end" collisionPadding={20} className="max-h-[60vh] w-88 space-y-5 overflow-y-auto">
                    <FilterChoices {...props} />
                </PopoverContent>
            </Popover>
            <Sheet>
                <SheetTrigger asChild>
                    <FilterButton chosen={chosen} className="h-10 max-md:w-10 max-md:p-0 lg:hidden" />
                </SheetTrigger>
                <WikiBottomSheet title="Filter and order">
                    <div className="space-y-6 overflow-y-auto px-5 pt-0.5 pb-5">
                        <FilterChoices {...props} />
                    </div>
                    <div className="border-t px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                        <SheetClose asChild>
                            <Button className="h-11 w-full font-normal">
                                {isFrontPage(view) || found === undefined ? "Done" : `Show ${found} ${found === 1 ? "page" : "pages"}`}
                            </Button>
                        </SheetClose>
                    </div>
                </WikiBottomSheet>
            </Sheet>
        </>
    );
}
