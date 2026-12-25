import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils.ts";

/** A page's tags. Each opens the wiki with the other pages that have it. */
export function WikiArticleTags({ tags, className }: { tags: string[]; className?: string }) {
    if (!tags?.length) return null;

    return (
        <ul aria-label="Tags" className={cn("flex flex-wrap gap-2", className)}>
            {tags.map((tag) => (
                <li key={tag}>
                    <Link
                        to="/wiki"
                        search={{ tags: [tag] }}
                        className="block rounded-md bg-row px-2.5 py-1 text-[13px] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {tag}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
