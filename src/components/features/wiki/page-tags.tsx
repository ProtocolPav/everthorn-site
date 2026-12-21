import type { StatusEnum } from "@/api/nexuscore/model";
import { cn } from "@/lib/utils.ts";
import { Tag } from "@/components/admin/tag.tsx";
import { getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { ProjectStatusTag } from "@/components/features/projects/project-parts.tsx";

/**
 * Tags are tinted at 10-15%, so over a cover image they sit on the row grey to
 * keep their colour and contrast (docs/design/public.md, Tags).
 */
function Plate({ className, children }: { className?: string; children: React.ReactNode }) {
    return <span className={cn("inline-flex rounded-sm bg-row", className)}>{children}</span>;
}

/** A page's category, in the category's own colour with its icon, so readers can scan the wiki by kind. */
function CategoryTag({ category, className }: { category: string; className?: string }) {
    const option = getCategory(category);
    const Icon = option?.icon;

    return (
        <Plate className={className}>
            <Tag className={option?.tint} icon={Icon && <Icon weight="bold" className="size-3" />}>
                {option?.label ?? category}
            </Tag>
        </Plate>
    );
}

/** A project's status, in the same words and colours as the admin and the map pins. */
function StatusTag({ status, className }: { status: StatusEnum; className?: string }) {
    return (
        <Plate className={className}>
            <ProjectStatusTag status={status} />
        </Plate>
    );
}

export { CategoryTag, StatusTag };
