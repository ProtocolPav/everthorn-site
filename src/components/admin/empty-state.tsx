import { cn } from "@/lib/utils.ts";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

interface EmptyStateProps extends Omit<React.ComponentProps<typeof Empty>, "title"> {
    icon: React.ReactNode;
    title: React.ReactNode;
    /** One line: why it's empty or what will show up here. */
    description?: React.ReactNode;
    /** At most one action, e.g. "Clear filters". */
    action?: React.ReactNode;
}

/** A shadcn Empty on the row surface, for an empty list or a done queue. */
function EmptyState({ icon, title, description, action, className, ...props }: EmptyStateProps) {
    return (
        <Empty className={cn("gap-3 rounded-xl border-0 bg-row px-6 py-8 md:p-8", className)} {...props}>
            <EmptyHeader className="gap-1">
                <EmptyMedia variant="icon" className="size-9 text-muted-foreground [&_svg:not([class*='size-'])]:size-4">
                    {icon}
                </EmptyMedia>
                <EmptyTitle className="text-sm font-bold tracking-normal">{title}</EmptyTitle>
                {description && <EmptyDescription className="text-xs font-light">{description}</EmptyDescription>}
            </EmptyHeader>
            {action && <EmptyContent>{action}</EmptyContent>}
        </Empty>
    );
}

export { EmptyState };
export type { EmptyStateProps };
