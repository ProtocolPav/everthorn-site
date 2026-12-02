import { cn } from "@/lib/utils.ts";

interface QuestTagsProps extends React.ComponentProps<"span"> {
    tags: string[];
    /** Tags shown before the rest are summed up as "+N". */
    max?: number;
}

/** A quest's tags as small muted chips, e.g. "ocean" "event" "+2". */
function QuestTags({ tags, max = 2, className, ...props }: QuestTagsProps) {
    if (tags.length === 0) return null;
    const shown = tags.slice(0, max);
    const hidden = tags.length - shown.length;

    return (
        <span data-slot="quest-tags" className={cn("flex min-w-0 flex-wrap items-center gap-1", className)} title={tags.join(", ")} {...props}>
            {shown.map((tag) => (
                <span key={tag} className="truncate rounded bg-muted px-1.5 py-px text-[11px] leading-4 text-muted-foreground">
                    {tag}
                </span>
            ))}
            {hidden > 0 && <span className="text-[11px] text-muted-foreground">+{hidden}</span>}
        </span>
    );
}

export { QuestTags };
