import { XIcon } from "@phosphor-icons/react";

import { projectStatusLabel } from "@/lib/projects.ts";
import type { WikiView } from "@/components/features/wiki/lib/wiki-view.ts";

interface WikiActiveFiltersProps {
    view: WikiView;
    onFilter: (change: Pick<WikiView, "status" | "tags">) => void;
}

function Chip({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onRemove}
            className="group inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-row-live pr-2 pl-2.5 text-[13px] outline-none transition-[background-color,scale] hover:bg-muted active:scale-97 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
            <span className="sr-only">Remove the filter</span>
            {children}
            <XIcon className="size-3 text-muted-foreground group-hover:text-foreground" />
        </button>
    );
}

/** The filters that hide behind the Filter button, so nobody wonders where the other pages went. */
export function WikiActiveFilters({ view, onFilter }: WikiActiveFiltersProps) {
    const tags = view.tags ?? [];
    if (!view.status && tags.length === 0) return null;

    return (
        <div data-slot="wiki-active-filters" className="mb-8 flex flex-wrap items-center gap-1.5">
            {view.status && <Chip onRemove={() => onFilter({ status: undefined })}>{projectStatusLabel(view.status)}</Chip>}
            {tags.map((tag) => (
                <Chip key={tag} onRemove={() => onFilter({ tags: tags.filter((other) => other !== tag) })}>
                    {tag}
                </Chip>
            ))}
            <button
                type="button"
                onClick={() => onFilter({ status: undefined, tags: undefined })}
                className="h-8 cursor-pointer rounded-md px-2 text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
                Clear filters
            </button>
        </div>
    );
}
