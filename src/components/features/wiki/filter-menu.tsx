import { FunnelSimpleIcon } from "@phosphor-icons/react";

import type { StatusEnum } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { PROJECT_STATUS_LABEL } from "@/lib/projects.ts";
import { Button } from "@/components/ui/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { isSameTag, type BrowsedWiki } from "@/components/features/wiki/lib/browse-pages.ts";
import type { WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

interface WikiFilterMenuProps {
    view: WikiView;
    wiki?: BrowsedWiki;
    onFilter: (change: Pick<WikiView, "status" | "tags">) => void;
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
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] outline-none transition-[background-color,color,scale] active:scale-97 focus-visible:ring-2 focus-visible:ring-ring/60",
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
            <div className="flex flex-wrap gap-1.5">{children}</div>
        </section>
    );
}

/** Narrowing down further than a section: by a project's status and by tags. */
export function WikiFilterMenu({ view, wiki, onFilter }: WikiFilterMenuProps) {
    const active = view.tags ?? [];
    const isActive = (tag: string) => active.some((other) => isSameTag(tag, other));
    const tags = wiki?.tags.filter(({ tag, count }) => count >= MIN_TAGGED || isActive(tag)) ?? [];
    const chosen = active.length + (view.status ? 1 : 0);

    const toggleTag = (tag: string) =>
        onFilter({ tags: isActive(tag) ? active.filter((other) => !isSameTag(tag, other)) : [...active, tag] });

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="flex-1 font-normal md:flex-none">
                    <FunnelSimpleIcon />
                    Filter
                    {chosen > 0 && (
                        <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[11px] text-primary-foreground tabular-nums">
                            {chosen}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" collisionPadding={20} className="max-h-[60vh] w-[min(22rem,calc(100vw-2.5rem))] space-y-5 overflow-y-auto">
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
            </PopoverContent>
        </Popover>
    );
}
