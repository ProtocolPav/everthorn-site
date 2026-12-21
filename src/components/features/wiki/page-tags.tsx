import type { StatusEnum } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Tag } from "@/components/admin/tag.tsx";
import { getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { ProjectStatusTag } from "@/components/features/projects/project-parts.tsx";

/**
 * A page's category: a grey tag with the category's icon. Grey on purpose, so
 * the project status is the only colour on a card.
 */
function CategoryTag({ category, className }: { category: string; className?: string }) {
    const option = getCategory(category);
    const Icon = option?.icon;

    return (
        <Tag className={className} icon={Icon && <Icon weight="bold" className="size-3" />}>
            {option?.label ?? category}
        </Tag>
    );
}

/**
 * A project's status tag, as in the admin. The tint is 10% colour, so it sits on
 * the admin's row grey to read the same over a bright cover image.
 */
function StatusTag({ status, className }: { status: StatusEnum; className?: string }) {
    return (
        <span className={cn("inline-flex rounded-sm bg-row", className)}>
            <ProjectStatusTag status={status} />
        </span>
    );
}

export { CategoryTag, StatusTag };
